frappe.ui.form.on('Cutting Slip', {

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
    }
});