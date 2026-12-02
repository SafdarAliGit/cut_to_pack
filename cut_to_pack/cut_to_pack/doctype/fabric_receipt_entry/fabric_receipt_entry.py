# Copyright (c) 2026, Safdar Ali and contributors
# For license information, please see license.txt

import frappe
from frappe import _
from frappe.model.document import Document
from frappe.utils import flt, get_link_to_form

KG_TO_LBS = 2.2046


class FabricReceiptEntry(Document):
	def validate(self):
		self.validate_fabric_item()
		if self.docstatus == 0:
			self.knitting_wastage_percentage = get_knitting_wastage_percentage()
		self.validate_ratio()
		self.calculate_yarn_qty()
		self.validate_available_qty()

	def on_submit(self):
		self.create_repack_stock_entry()

	def on_cancel(self):
		self.cancel_stock_entry()

	def validate_fabric_item(self):
		if frappe.db.get_value("Item", self.fabric_item, "item_group") != "Fabric":
			frappe.throw(_("Fabric Item {0} must belong to Item Group 'Fabric'.").format(self.fabric_item))

	def validate_ratio(self):
		total = sum(flt(d.ratio) for d in self.yarn_items)
		if abs(total - 100) > 0.001:
			frappe.throw(_("Total Ratio of yarn items must be 100%. Current total: {0}%").format(flt(total, 3)))

	def calculate_yarn_qty(self):
		for d in self.yarn_items:
			d.qty = calculate_qty(self.fabric_qty, d.ratio, self.knitting_wastage_percentage)

	def validate_available_qty(self):
		# accumulate per batch + warehouse so multiple rows can't over-consume the same batch
		required = {}
		for d in self.yarn_items:
			d.available_qty = get_available_qty(d.batch, d.source_warehouse, d.yarn_item)
			key = (d.batch, d.source_warehouse)
			required[key] = required.get(key, 0) + flt(d.qty)
			if required[key] > flt(d.available_qty) + 0.0001:
				frappe.throw(
					_("Row #{0}: Qty {1} of Yarn Item {2} exceeds Available Qty {3} in Batch {4} / Warehouse {5}.").format(
						d.idx, flt(required[key], 3), d.yarn_item, flt(d.available_qty, 3), d.batch, d.source_warehouse
					)
				)

	def create_repack_stock_entry(self):
		se = frappe.new_doc("Stock Entry")
		se.stock_entry_type = "Repack"
		se.purpose = "Repack"
		se.company = frappe.db.get_value("Warehouse", self.target_warehouse, "company")
		se.set_posting_time = 1
		se.posting_date = self.date
		se.remarks = _("Against Fabric Receipt Entry {0}").format(self.name)

		for d in self.yarn_items:
			if not flt(d.qty):
				continue
			se.append("items", {
				"item_code": d.yarn_item,
				"qty": flt(d.qty),
				"s_warehouse": d.source_warehouse,
				"batch_no": d.batch,
				"use_serial_batch_fields": 1,
			})

		se.append("items", {
			"item_code": self.fabric_item,
			"qty": flt(self.fabric_qty),
			"t_warehouse": self.target_warehouse,
			"is_finished_item": 1,
		})

		se.insert(ignore_permissions=True)
		se.submit()

		self.db_set("stock_entry", se.name)
		frappe.msgprint(_("Repack Stock Entry {0} created.").format(get_link_to_form("Stock Entry", se.name)))

	def cancel_stock_entry(self):
		if not self.stock_entry:
			return
		se = frappe.get_doc("Stock Entry", self.stock_entry)
		if se.docstatus == 1:
			se.flags.ignore_permissions = True
			se.cancel()
			frappe.msgprint(_("Stock Entry {0} cancelled.").format(get_link_to_form("Stock Entry", se.name)))


def calculate_qty(fabric_qty, ratio, wastage):
	fabric_qty = flt(fabric_qty)
	return flt((fabric_qty * flt(ratio) / 100) * KG_TO_LBS + (fabric_qty * flt(wastage) / 100), 3)


@frappe.whitelist()
def get_knitting_wastage_percentage():
	return flt(frappe.db.get_single_value("Cut To Pack Settings", "knitting_wastage_percentage"))


@frappe.whitelist()
def get_available_qty(batch, warehouse, item_code=None):
	if not batch or not warehouse:
		return 0
	from erpnext.stock.doctype.batch.batch import get_batch_qty

	return flt(get_batch_qty(batch_no=batch, warehouse=warehouse, item_code=item_code))
