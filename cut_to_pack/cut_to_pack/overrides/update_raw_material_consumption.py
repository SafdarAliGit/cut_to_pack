# apps/your_app/your_app/purchase_receipt_hooks.py  (or wherever you keep custom logic)

import frappe
from frappe.utils import flt


def update_raw_material_consumption(doc, method):
    """
    Rebuilds `custom_raw_material_consumption` on Purchase Receipt by matching
    each Purchase Receipt Item (custom_fabric_item + custom_part) against the
    `custom_yarn_detail_po` child table of the linked Purchase Order.

    Hooked on `validate` so the table is (re)built on every save/update,
    within the same transaction (safe to run repeatedly - no duplicates).
    """

    # cache PO -> Yarn Detail PO rows so we don't re-fetch per item
    po_yarn_cache = {}
    new_rows = []

    for pr_item in doc.items:
        po_no = pr_item.purchase_order
        fabric_item = pr_item.custom_fabric_item
        part = pr_item.custom_part

        if not po_no or not fabric_item:
            continue

        if po_no not in po_yarn_cache:
            po_yarn_cache[po_no] = frappe.get_all(
                "Yarn Detail PO",
                filters={"parent": po_no, "parenttype": "Purchase Order",
                         "parentfield": "custom_yarn_detail_po"},
                fields=["item_code", "yarn_item", "qty", "yarn_qty","uom", "part"],
            )

        for yd in po_yarn_cache[po_no]:
            if yd.item_code != fabric_item:
                continue

            # part matching: exact match required if PR item specifies a part,
            # otherwise match any part on the PO row
            if part and yd.part and part != yd.part:
                continue

            qty = flt(pr_item.qty)
            yarn_qty = flt(yd.yarn_qty)
            uom = yd.uom

            new_rows.append({
                "item_code": fabric_item,
                "yarn_item": yd.yarn_item,
                "qty": qty,
                "yarn_qty": yarn_qty,
                "uom": uom,
                "part": yd.part,
                "purchase_order": po_no,
                "yarn_consumption_qty": flt(yarn_qty * qty * 2.2046),
            })

    # clear and rebuild - idempotent on every save
    doc.set("custom_raw_material_consumption", [])
    for row in new_rows:
        doc.append("custom_raw_material_consumption", row)