import frappe
from frappe.utils import flt


def update_raw_material_consumption(doc, method):
    """
    Rebuilds `custom_raw_material_consumption` on Purchase Receipt by matching
    each Purchase Receipt Item (custom_fabric_item + custom_part) against the
    `custom_yarn_detail_po` child table of the linked Purchase Order.
    Match requires BOTH item_code AND part to be equal.
    """
    settings = frappe.get_single("Cut To Pack Settings")
    po_yarn_cache = {}
    new_rows = []

    for pr_item in doc.items:
        po_no = pr_item.purchase_order
        fabric_item = pr_item.custom_fabric_item
        part = pr_item.custom_part
        color = pr_item.custom_color

        if not po_no or not fabric_item:
            continue

        if po_no not in po_yarn_cache:
            po_yarn_cache[po_no] = frappe.get_all(
                "Yarn Detail PO",
                filters={"parent": po_no, "parenttype": "Purchase Order",
                         "parentfield": "custom_yarn_detail_po"},
                fields=["item_code", "yarn_item", "qty", "yarn_qty","uom", "part","ratio","fabric_qty", "color"],
            )

        for yd in po_yarn_cache[po_no]:
            # strict match: both item_code and part must be equal
            if yd.item_code != fabric_item and yd.part != part and yd.color != color:
                continue

            qty = flt(pr_item.qty)
            yarn_qty = flt(yd.yarn_qty)
            uom = yd.uom
            color = yd.color

            new_rows.append({
                "item_code": fabric_item,
                "yarn_item": yd.yarn_item,
                "qty": qty,
                "yarn_qty": yarn_qty,
                "uom": uom,
                "part": yd.part,
                "purchase_order": po_no,
                "ratio": yd.ratio,
                "fabric_qty": yd.fabric_qty,
                "yarn_consumption_qty": round((qty*yd.ratio/100) + ((qty*yd.ratio/100) * settings.knitting_deduction_percentage/100), 2),
                "color": color,
            })

    doc.set("custom_raw_material_consumption", [])
    for row in new_rows:
        doc.append("custom_raw_material_consumption", row)


