

frappe.ui.form.on("Cutting Receipt", {
    cutting_slip(frm) {
        if (!frm.doc.cutting_slip) {
            frm.clear_table("cutting_receipt_item");
            frm.refresh_field("cutting_receipt_item");
            return;
        }

        frappe.call({
            method: "cut_to_pack.cut_to_pack.overrides.get_cutting_slip_details.get_cutting_slip_details",
            args: {
                cutting_slip: frm.doc.cutting_slip
            },
            callback(r) {
                if (r.message && Object.keys(r.message).length > 0) {
                    frm.clear_table("cutting_receipt_item");

                    let row = frm.add_child("cutting_receipt_item");
                    row.article = r.message.item_code;
                    row.color   = r.message.custom_color;
                    row.size    = r.message.custom_size;
                    row.style   = r.message.custom_style;

                    frm.refresh_field("cutting_receipt_item");

                    frappe.show_alert({
                        message: __("Details fetched successfully."),
                        indicator: "green"
                    });
                } else {
                    frm.clear_table("cutting_receipt_item");
                    frm.refresh_field("cutting_receipt_item");
                }
            }
        });
    }
});