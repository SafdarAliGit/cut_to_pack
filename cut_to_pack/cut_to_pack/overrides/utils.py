import frappe

def get_doctypes_by_field(doctype_name, field_name, field_value):
    """Fetch all matching documents based on a field filter."""
    return frappe.get_all(doctype_name, filters={field_name: field_value}, fields=["name", "docstatus", "amended_from"])


# def get_supplier_by_item_code(item_code):
#     if not item_code:
#         return None

#     result = frappe.db.sql("""
#         SELECT pi.supplier
#         FROM `tabPurchase Invoice Item` pii
#         INNER JOIN `tabPurchase Invoice` pi ON pi.name = pii.parent
#         WHERE pii.item_code = %s
#           AND pi.docstatus = 1
#         ORDER BY pi.posting_date DESC, pi.creation DESC
#         LIMIT 1
#     """, item_code, as_dict=1)

#     return result[0].supplier if result else None

def get_price_list_by_item_code(item_code):
    if not item_code:
        return None

    result = frappe.db.sql("""
        SELECT price_list, price_list_rate
        FROM `tabItem Price`
        WHERE item_code = %s
        ORDER BY modified DESC
        LIMIT 1
    """, (item_code,), as_dict=True)

    return result[0] if result else {}