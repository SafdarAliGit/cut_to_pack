frappe.ui.form.on('Cutting Slip', {
    refresh:function(frm) {
        frm.set_query('dyed_subcontracting_receipt_no', function() {
            if (frm.doc.sale_order_no && frm.doc.project) {
                return {
                    filters: {
                        'project': frm.doc.project,
                        'sales_order': frm.doc.sale_order_no

                    }
                };
            }
        
        });
    },

    sales_order_no: function(frm) {
        // Trigger re-evaluation of the query when SO changes
        frm.set_query('article', function() {
            if (!frm.doc.sals_order_no) {
                return {}; // no filter if SO not selected
            }
            return {
                query: 'cut_to_pack.cut_to_pack.overrides.get_items_from_sales_order.get_items_from_sales_order',
                filters: {
                    sales_order_no: frm.doc.sale_order_no
                }
            };
        });

        // Clear article if SO changes
        frm.set_value('article', '');
    },

    onload: function(frm) {
        // Also apply on load in case SO is already set
        frm.set_query('article', function() {
            if (!frm.doc.sale_order_no) {
                return {};
            }
            return {
                query: 'cut_to_pack.cut_to_pack.overrides.get_items_from_sales_order.get_items_from_sales_order',
                filters: {
                    sales_order_no: frm.doc.sale_order_no
                }
            };
        });
    },
    dyed_subcontracting_receipt_no: function(frm) {
        const receipt_no = frm.doc.dyed_subcontracting_receipt_no;

        if (!receipt_no) {
            frm.clear_table("cutting_slip_item");
            frm.refresh_field("cutting_slip_item");
            return;
        }

        frappe.call({
            method: "cut_to_pack.cut_to_pack.overrides.get_subcontracting_receipt_items.get_subcontracting_receipt_items",
            args: {
                subcontracting_receipt: receipt_no
            },
            callback: function(r) {
                if (!r.message || !r.message.length) {
                    frappe.msgprint(__("No items found for the selected Subcontracting Receipt."));
                    return;
                }

                frm.clear_table("cutting_slip_item");

                r.message.forEach(function(item) {
                    let row = frm.add_child("cutting_slip_item");
                    row.fabric_item  = item.item_code;
                    row.fabric_lot_no = item.batch_no;
                    row.supplier     = item.supplier;
                    row.qty          = item.qty;
                    row.dia          = item.custom_dia;
                    row.guage        = item.custom_guage;
                    row.color        = item.custom_color;
                });

                frm.refresh_field("cutting_slip_item");
            }
        });
    }
});
