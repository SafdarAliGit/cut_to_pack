import frappe


def _linked_packing_lists(doc):
	return list({row.custom_packing_list for row in doc.items if row.custom_packing_list})


def _set_status(packing_lists, status):
	for name in packing_lists:
		frappe.db.set_value("Packing List", name, "status", status)


def on_submit(doc, method=None):
	_set_status(_linked_packing_lists(doc), "Delivered")


def on_cancel(doc, method=None):
	_set_status(_linked_packing_lists(doc), "Not Delivered")
