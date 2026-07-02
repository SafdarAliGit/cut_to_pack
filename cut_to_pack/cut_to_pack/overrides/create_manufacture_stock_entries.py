import frappe
from frappe import _
from frappe.utils import flt


def create_manufacture_stock_entries(doc, method):
    """
    Purchase Receipt on_submit hook.
    Creates one Stock Entry (Manufacture) per finished item row in `items`,
    consuming raw materials matched from `custom_raw_material_consumption`
    via (custom_fabric_item, custom_part) == (item_code, part).
    """
    rm_warehouse = frappe.db.get_value("Supplier", doc.supplier, "custom_supplier_warehouse")

    if not rm_warehouse:
        frappe.throw("No Supplier Warehouse set for Supplier {0} for raw materials - cannot auto-create Manufacture Stock Entries".format(doc.supplier))

    if not doc.get("custom_raw_material_consumption"):
        return

    for fg_row in doc.items:
        if not fg_row.custom_fabric_item or not fg_row.custom_part:
            continue

        raw_materials = [
            rm for rm in doc.custom_raw_material_consumption
            if rm.item_code == fg_row.custom_fabric_item
            and rm.part == fg_row.custom_part
        ]

        if not raw_materials:
            # DEFAULT: skip row silently if no raw material match found.
            # Change to frappe.throw() below if this should hard-stop submission instead.
            print(f"[Raw Material Consumption] No match for PR row {fg_row.idx} "
                  f"(custom_fabric_item={fg_row.custom_fabric_item}, "
                  f"custom_part={fg_row.custom_part}) - skipping Stock Entry creation")
            continue

        se = build_manufacture_stock_entry(doc, fg_row, raw_materials)
        se.insert(ignore_permissions=True)
        se.submit()

        print(f"Created Stock Entry {se.name} for PR row {fg_row.idx} "
              f"(finished item: {fg_row.custom_fabric_item})")


def build_manufacture_stock_entry(pr, fg_row, raw_materials):
    se = frappe.new_doc("Stock Entry")
    se.stock_entry_type = "Manufacture"
    se.purpose = "Manufacture"
    se.company = pr.company
    se.posting_date = pr.posting_date
    se.posting_time = pr.posting_time


    # --- Resolve raw material warehouse (= supplier name) ---
    

    # --- Raw materials consumed ---
    for rm in raw_materials:
        se.append("items", {
            "item_code": rm.yarn_item,
            "qty": flt(rm.yarn_consumption_qty),
            "s_warehouse": rm_warehouse,
            "is_finished_item": 0,
        })

    # --- Finished item produced ---
    se.append("items", {
        "item_code": fg_row.custom_fabric_item,
        "qty": flt(fg_row.qty),
        "t_warehouse": fg_row.warehouse,
        "is_finished_item": 1,
    })

    se.fg_completed_qty = flt(fg_row.qty)

    # --- Additional cost from PR item amount ---
    if flt(fg_row.amount):
        se.append("additional_costs", {
            "expense_account": get_default_expense_account(pr.company),
            "description": f"PR {pr.name} row {fg_row.idx} ({fg_row.custom_part or ''})",
            "amount": flt(fg_row.amount),
        })

    return se




def get_default_expense_account(company):
    # DEFAULT: uses Company's Default Expense Account.
    # Change this if additional costs should post to a fixed/different account.
    account = frappe.db.get_value("Company", company, "default_expense_account")
    if not account:
        frappe.throw(
            _("Set a Default Expense Account for company {0} "
              "to auto-create Manufacture Stock Entries.").format(company)
        )
    return account