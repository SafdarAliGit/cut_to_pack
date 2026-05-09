frappe.ui.form.on("Purchase Order",function(){

})

frappe.ui.form.on("Purchase Order Item", {
    custom_bags: function(frm, cdt, cdn) {
        var d = locals[cdt][cdn];
        let bags = d.custom_bags || 0;
        let qty = flt(bags) * 100;

        frappe.model.set_value(cdt, cdn, "qty", qty);
    }
});