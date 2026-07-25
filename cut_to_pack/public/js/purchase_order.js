frappe.ui.form.on("Purchase Order", {
    refresh(frm) {
        if (frm.doc.custom_request_for === "Dyeing Services") {
            frm.add_custom_button(__("Fabric Issue Entry"), () => {
                frappe.new_doc("Fabric Issue Entry", {
                    purchase_order_no: frm.doc.name
                });
            });
        }

        if (frm.doc.custom_request_for === "Yarn Dyeing") {
            frm.add_custom_button(__("Yarn Issue Entry"), () => {
                frappe.new_doc("Yarn Issue Entry", {
                    purchase_order_no: frm.doc.name
                });
            });
        }
            
        // for Fabric Material Request
        if (
            frm.doc.docstatus === 0 &&
            frm.doc.supplier
        ) {

            frm.add_custom_button(
                __("Yarn Dyeing Material Request"),
                () => {
                    erpnext.buying.fabric_material_request.make(frm);
                }
                
            );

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

// for Fabric Material Request

erpnext.buying.fabric_material_request = {

    make: function (frm) {

        let d = new frappe.ui.form.MultiSelectDialog({

            doctype: "Material Request",

            target: frm,

            setters: {
                company: frm.doc.company,
                schedule_date: undefined,
            },

            add_filters_group: 1,

            date_field: "transaction_date",

            get_query() {
                return {
                    filters: {
                        docstatus: 1,
                        material_request_type: "Purchase",
                        status: ["!=", "Stopped"],
                        per_ordered: ["<", 100],
                        custom_request_for: "Yarn Dyeing",
                    }
                };
            },

            action(selections) {

                if (!selections.length) {
                    return;
                }

                // Hide the dialog
                d.dialog.hide();

                frappe.call({
                    method: "cut_to_pack.cut_to_pack.overrides.get_fabric_item_from_material_request.get_fabric_item_from_material_request",
                    args: {
                        source_names: selections,
                        target_doc: frm.doc
                    },
                    freeze: true,
                    callback: function (r) {

                        if (!r.exc) {

                            frm.clear_table("items");

                            (r.message.items || []).forEach(function(row) {
                                frm.add_child("items", row);
                            });

                            frm.refresh_field("items");
                        }
                    }
                });
            }
        });

    }

};