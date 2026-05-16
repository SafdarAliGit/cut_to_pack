
import frappe
from frappe.utils import flt

@frappe.whitelist()
def create_material_request_for_service(sales_order, schedule_date):
    """
    Create Material Request for Purchase from Inquiry Cost Sheet Garment.
    - item_code in MR child  -> hardcoded "Knitting Services"
    - custom_fabric_item     -> item_code from Job Costing Fabric
    """
    settings = frappe.get_single("Cut To Pack Settings")
    if not sales_order:
        frappe.throw("Sales Order is required.")

    so       = frappe.get_doc("Sales Order", sales_order)
    customer = so.customer

    if not so.items:
        frappe.throw("No items found in Sales Order.")

    # key: fabric_item_code, value: total_qty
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
                "article_no" : article_no,
            },
            "name"
        )

        if not master:
            frappe.throw(
                f"No active Inquiry Cost Sheet Garment found for "
                f"Article: <b>{article_no}</b> and Buyer: <b>{customer}</b>."
            )

        fabric_items = frappe.get_all(
            "Job Costing Fabric",
            filters={"parent": master},
            fields=["item_code", "qty"]   # item_code -> custom_fabric_item
        )

        if not fabric_items:
            frappe.msgprint(
                f"No fabric items in Cost Sheet: <b>{master}</b>. Skipping.",
                indicator="orange"
            )
            continue

        for fabric in fabric_items:
            fabric_item_code = fabric.item_code
            total_qty        = flt(fabric.qty) * so_qty
            grouped_items[fabric_item_code] = grouped_items.get(fabric_item_code, 0) + total_qty

    if not grouped_items:
        frappe.throw("No fabric items found to create Material Request.")

    default_warehouse = frappe.db.get_single_value("Stock Settings", "default_warehouse")
    service_uom       = frappe.db.get_value("Item", "Knitting Services", "stock_uom")
    schedule          = schedule_date or frappe.utils.today()

    mr                           = frappe.new_doc("Material Request")
    mr.material_request_type     = "Purchase"
    mr.company                   = so.company
    mr.transaction_date          = frappe.utils.today()
    mr.schedule_date             = schedule
    mr.custom_customer           = so.customer
    mr.custom_po_no              = so.po_no
    mr.custom_sales_order        = so.name
    mr.custom_merchandisers_name = so.custom_merchandisers_name

    for fabric_item_code, qty in grouped_items.items():
        mr.append("items", {
            "item_code"          : "Knitting Services",  # hardcoded service item
            "custom_fabric_item" : fabric_item_code,     # from Job Costing Fabric.item_code
            "qty"                : float(qty)-(float(qty)*(settings.knitting_deduction_percentage/100)),
            "schedule_date"      : schedule,
            "uom"                : service_uom,
            "warehouse"          : default_warehouse,
        })

    mr.insert()
    # -----------------------
    # TODO: Creating second material request for yarn
    # -----------------------
    mr1                           = frappe.new_doc("Material Request")
    mr1.material_request_type     = "Purchase"
    mr1.company                   = so.company
    mr1.transaction_date          = frappe.utils.today()
    mr1.schedule_date             = schedule
    mr1.custom_customer           = so.customer
    mr1.custom_po_no              = so.po_no
    mr1.custom_sales_order        = so.name
    mr1.custom_merchandisers_name = so.custom_merchandisers_name

    for fabric_item_code, qty in grouped_items.items():
        mr1.append("items", {
            "item_code"          : "Dyeing Services",  # hardcoded service item
            "custom_fabric_item" : fabric_item_code,     # from Job Costing Fabric.item_code
            "qty"                : float(qty)-(float(qty)*(settings.dyeing_deduction_percentage/100)),
            "schedule_date"      : schedule,
            "uom"                : service_uom,
            "warehouse"          : default_warehouse,
        })

    mr1.insert()