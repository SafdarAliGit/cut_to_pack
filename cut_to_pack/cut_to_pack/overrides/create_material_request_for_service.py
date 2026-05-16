import frappe
from frappe.utils import flt

@frappe.whitelist()
def create_material_request_for_service(sales_order, schedule_date):
    """
    Create Material Request for Purchase from Inquiry Cost Sheet Garment
    based on Sales Order Items. item_code is hardcoded as 'Knitting Services',
    and the fabric item from Job Costing Fabric goes into custom_fabric_item.
    """
    if not sales_order:
        frappe.throw("Sales Order is required.")

    so = frappe.get_doc("Sales Order", sales_order)
    customer = so.customer

    if not so.items:
        frappe.throw("No items found in Sales Order.")

    # { (yarn_item, fabric_item): total_qty }
    grouped_items = {}

    for item in so.items:
        article_no = item.item_code
        so_qty     = flt(item.qty)

        master = frappe.db.get_value(
            "Inquiry Cost Sheet Garment",
            {
                "is_active"  : 1,
                "docstatus"  : 1,
                "buyer_name" : customer,
                "article_no" : article_no
            },
            "name"
        )

        if not master:
            frappe.throw(
                f"No active Inquiry Cost Sheet Garment found for Article: <b>{article_no}</b> "
                f"and Buyer: <b>{customer}</b>."
            )

        fabric_items = frappe.get_all(
            "Job Costing Fabric",
            filters={"parent": master},
            fields=["yarn_item", "qty"]
        )

        if not fabric_items:
            frappe.msgprint(
                f"No fabric items found in Cost Sheet: <b>{master}</b>. Skipping.",
                indicator="orange"
            )
            continue

        for fabric in fabric_items:
            fabric_item = fabric.yarn_item          # goes to custom_fabric_item
            total_qty   = flt(fabric.qty) * so_qty
            key         = fabric_item               # group by fabric_item

            grouped_items[key] = grouped_items.get(key, 0) + total_qty

    if not grouped_items:
        frappe.throw("No fabric items found to create Material Request.")

    # Fetch warehouse once
    default_warehouse = frappe.db.get_single_value("Stock Settings", "default_warehouse")
    service_uom       = frappe.db.get_value("Item", "Knitting Services", "stock_uom")

    mr = frappe.new_doc("Material Request")
    mr.material_request_type     = "Purchase"
    mr.company                   = so.company
    mr.transaction_date          = frappe.utils.today()
    mr.schedule_date             = schedule_date or frappe.utils.today()
    mr.custom_customer           = so.customer
    mr.custom_po_no              = so.po_no
    mr.custom_sales_order        = so.name
    mr.custom_merchandisers_name = so.custom_merchandisers_name

    for fabric_item, qty in grouped_items.items():
        mr.append("items", {
            "item_code"         : "Knitting Services",   # hardcoded
            "custom_fabric_item": fabric_item,           # from Job Costing Fabric
            "qty"               : qty,
            "schedule_date"     : schedule_date or frappe.utils.today(),
            "uom"               : service_uom,
            "warehouse"         : default_warehouse,
        })

    mr.insert()
    return mr