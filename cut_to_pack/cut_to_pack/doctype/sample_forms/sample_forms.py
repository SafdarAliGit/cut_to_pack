# Copyright (c) 2026, Safdar Ali and contributors
# For license information, please see license.txt

import frappe
from frappe.model.document import Document


class SampleForms(Document):
	pass


@frappe.whitelist()
def get_routing_days(customer, sample_type):
	routing = frappe.db.get_value("Sample Routing", {"customer": customer}, "name")
	if not routing:
		return None

	return frappe.db.get_value(
		"Sample Routing Item",
		{"parenttype": "Sample Routing", "parent": routing, "sample_type": sample_type},
		"days",
	)


@frappe.whitelist()
@frappe.validate_and_sanitize_search_inputs
def get_sample_types(doctype, txt, searchfield, start, page_len, filters):
	customer = filters.get("customer")
	if not customer:
		return []

	return frappe.db.sql(
		"""
		select distinct sri.sample_type
		from `tabSample Routing Item` sri
		inner join `tabSample Routing` sr on sr.name = sri.parent
		where sri.parenttype = 'Sample Routing'
			and sr.customer = %(customer)s
			and sri.sample_type like %(txt)s
		order by sri.sample_type
		limit %(start)s, %(page_len)s
		""",
		{"customer": customer, "txt": f"%{txt}%", "start": start, "page_len": page_len},
	)
