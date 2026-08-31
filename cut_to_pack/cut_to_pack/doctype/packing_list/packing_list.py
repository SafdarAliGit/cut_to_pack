# Copyright (c) 2026, Safdar Ali and contributors
# For license information, please see license.txt

import frappe
from frappe import _
from frappe.model.document import Document
from frappe.model.mapper import get_mapped_doc
from frappe.utils import flt, cint


class PackingList(Document):
	def validate(self):
		self.calculate_packing_detail()
		self.calculate_totals()

		if not self.status:
			self.status = "Not Delivered"

	def calculate_packing_detail(self):
		for row in self.packing_detail:
			row.pack_qty = cint(row.pcs_per_ctn) * cint(row.no_of_ctn) + cint(row.loose_pcs)
			row.short_excess_percentage = (flt(row.pack_qty) / flt(row.qty) * 100) if flt(row.qty) else 0
			row.net_weight = flt(row.weight_per_pcs) * flt(row.pack_qty)
			row.ctn_weight = cint(row.no_of_ctn) * flt(row.weight_per_ctn)
			row.gross_weight = flt(row.net_weight) + flt(row.ctn_weight)

	def calculate_totals(self):
		total_ctn = 0
		total_pack_qty = 0
		for row in self.packing_detail:
			total_ctn += cint(row.no_of_ctn) + cint(row.loose_ctn)
			total_pack_qty += cint(row.pack_qty)

		self.total_ctn = total_ctn
		self.total_pack_qty = total_pack_qty


@frappe.whitelist()
def get_items_from_sales_order(sales_order):
	"""Fetch Sales Order Item rows to prefill Packing Detail when a Sales Order is selected."""
	if not sales_order:
		frappe.throw(_("Sales Order is required."))

	if not frappe.has_permission("Sales Order", "read", sales_order):
		frappe.throw(_("Not permitted"), frappe.PermissionError)

	rows = frappe.get_all(
		"Sales Order Item",
		filters={"parent": sales_order},
		fields=["name", "item_code", "custom_size", "custom_style", "custom_color", "qty", "rate","packing_average"],
		order_by="idx",
	)

	return [
		{
			"sales_order_item": row.name,
			"article": row.item_code,
			"size": row.custom_size,
			"style": row.custom_style,
			"color": row.custom_color,
			"qty": row.qty,
			"rate": row.rate,
			"packing_average": row.packing_average,
			"sales_order": sales_order,
		}
		for row in rows
	]


@frappe.whitelist()
def make_delivery_note(source_name, target_doc=None):
	def set_missing_values(source, target):
		target.run_method("set_missing_values")
		target.run_method("set_po_nos")
		target.run_method("calculate_taxes_and_totals")

	def update_item(source, target, source_parent):
		target.against_sales_order = source_parent.sales_order
		target.custom_packing_list = source_parent.name

	doc = get_mapped_doc(
		"Packing List",
		source_name,
		{
			"Packing List": {
				"doctype": "Delivery Note",
				"validation": {"docstatus": ["=", 1]},
			},
			"Packing Detail": {
				"doctype": "Delivery Note Item",
				"field_map": {
					"article": "item_code",
					"size": "custom_size",
					"style": "custom_style",
					"color": "custom_color",
					"pack_qty": "qty",
					"rate": "rate",
					"sales_order_item": "so_detail",
				},
				"postprocess": update_item,
				"condition": lambda d: d.article,
			},
		},
		target_doc,
		set_missing_values,
	)

	return doc
