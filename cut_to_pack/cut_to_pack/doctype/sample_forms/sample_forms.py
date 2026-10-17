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
