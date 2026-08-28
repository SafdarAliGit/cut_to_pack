# Copyright (c) 2026, Safdar Ali and contributors
# For license information, please see license.txt

import frappe
from frappe import _
from frappe.model.document import Document
from frappe.utils import flt, cint


class MultiPackingList(Document):
	def validate(self):
		self.validate_duplicate_sales_orders()
		self.calculate_packing_detail()
		self.calculate_totals()

	def validate_duplicate_sales_orders(self):
		seen = set()
		for row in self.sales_orders:
			if row.sales_order in seen:
				frappe.throw(_("Sales Order {0} has been added more than once in row {1}.").format(
					frappe.bold(row.sales_order), row.idx
				))
			seen.add(row.sales_order)

	def calculate_packing_detail(self):
		for row in self.packing_detail:
			row.pack_qty = cint(row.pcs_per_ctn) * cint(row.no_of_ctn) + cint(row.loose_pcs)
			row.short_excess_percentage = (flt(row.pack_qty) / flt(row.qty) * 100) if flt(row.qty) else 0
			row.net_weight = flt(row.weight_per_pcs) * flt(row.pack_qty)
			row.ctn_weight = cint(row.no_of_ctn) * flt(row.weight_per_ctn)
			row.gross_weight = flt(row.net_weight) + flt(row.ctn_weight)
			row.net_weight_total_ctn = cint(row.no_of_ctn) * flt(row.weight_per_ctn)
			row.gross_weight_total_ctn = cint(row.no_of_ctn) * flt(row.gross_weight_per_ctn)

	def calculate_totals(self):
		total_ctn = 0
		total_pack_qty = 0
		total_net_weight = 0
		total_gross_weight = 0
		for row in self.packing_detail:
			total_ctn += cint(row.no_of_ctn) + cint(row.loose_ctn)
			total_pack_qty += cint(row.pack_qty)
			total_net_weight += flt(row.net_weight_total_ctn)
			total_gross_weight += flt(row.gross_weight_total_ctn)

		self.total_ctn = total_ctn
		self.total_pack_qty = total_pack_qty
		self.total_net_weight = total_net_weight
		self.total_gross_weight = total_gross_weight


@frappe.whitelist()
def get_items_from_sales_orders(sales_orders):
	"""Fetch Sales Order Item rows from one or more Sales Orders to prefill
	Packing Detail when the Sales Orders table changes."""
	sales_orders = frappe.parse_json(sales_orders)
	sales_orders = [so for so in sales_orders if so]

	if not sales_orders:
		return []

	for sales_order in sales_orders:
		if not frappe.has_permission("Sales Order", "read", sales_order):
			frappe.throw(_("Not permitted"), frappe.PermissionError)

	rows = frappe.get_all(
		"Sales Order Item",
		filters={"parent": ["in", sales_orders]},
		fields=["name", "parent", "item_code", "custom_size", "custom_style", "custom_color", "qty", "rate", "packing_average"],
		order_by="idx",
	)

	return [
		{
			"sales_order": row.parent,
			"sales_order_item": row.name,
			"article": row.item_code,
			"size": row.custom_size,
			"style": row.custom_style,
			"color": row.custom_color,
			"qty": row.qty,
			"rate": row.rate,
			"packing_average": row.packing_average,
		}
		for row in rows
	]
