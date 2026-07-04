frappe.ui.form.on("Purchase Order", {
    refresh(frm) {
        if (frm.doc.custom_request_for === "Dyeing Services") {
            frm.add_custom_button(__("Fabric Issue Entry"), () => {
                frappe.new_doc("Fabric Issue Entry", {
                    purchase_order_no: frm.doc.name
                });
            });
        }
    }
})

frappe.ui.form.on("Purchase Order Item", {
    custom_bags: function(frm, cdt, cdn) {
        var d = locals[cdt][cdn];
        if(d.custom_item_group == "Yarn"){
        let bags = d.custom_bags || 0;
        let qty = flt(bags) * 100;
        frappe.model.set_value(cdt, cdn, "qty", qty);
        } else{
            frappe.model.set_value(cdt, cdn, "custom_bags", 0);
            frappe.model.set_value(cdt, cdn, "qty", 1);
        }
       
    },
    item_code: function(frm, cdt, cdn) {
        var d = locals[cdt][cdn];
        if(d.custom_item_group == "Yarn"){
        let bags = d.custom_bags || 0;
        let qty = flt(bags) * 100;
        frappe.model.set_value(cdt, cdn, "qty", qty);
        } else{
            frappe.model.set_value(cdt, cdn, "custom_bags", 0);
            frappe.model.set_value(cdt, cdn, "qty", 1);
        }
       
    }
});