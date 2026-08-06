frappe.ui.form.on('Sales Order', {
    // ── Field triggers ────────────────────────────────────────────────────────
	custom_article_no(frm) {
		trigger_size_range_generation(frm);
	},
 
	custom_size_range_template(frm) {
		trigger_size_range_generation(frm);
	},
 
	// ── Reset tracker on form load / new doc ─────────────────────────────────
	setup(frm) {
		frm._generated_pairs = new Set();
	},
 

refresh(frm) {
    frm.set_query("custom_article_no", function() {
    return {
        filters: [
            ["item_group", "=", "Products"]
        ]
    };
    });
    

    // ── Material Requests group ──────────────────────────────────────────
    if (parseInt(frm.doc.custom_procure_ready_fabric) === 0) {
    frm.add_custom_button(__('Yarn'), function() {
        create_material_request_for_fabric(frm);
    }, __('Material Request'));

     frm.add_custom_button(__('Knitting Service'), function() {
        create_material_request_for_knitting_service(frm);
    }, __('Material Request'));
    }else{
       frm.remove_custom_button(__('Yarn'), __('Material Request'));
       frm.remove_custom_button(__('Knitting Service'), __('Material Request'));
    }

  

    frm.add_custom_button(__('Accessories'), function() {
        create_material_request_for_accessories(frm);
    }, __('Material Request'));

     frm.add_custom_button(__('Other Accessories'), function() {
        create_material_request_for_other_accessories(frm);
    }, __('Material Request'));



     frm.add_custom_button(__('Ready Fabric'), function() {
        create_material_request_for_knitting_service(frm);
    }, __('Material Request'));

    frm.add_custom_button(__('Dyeing Service'), function() {
        create_material_request_for_dyeing_service(frm);
    }, __('Material Request'));

    frm.add_custom_button(__('Yarn Dyeing'), function() {
        create_material_request_for_yarn_dyeing(frm);
    }, __('Material Request'));
    // Style the group button itself
    // frm.page.btn_primary.hide(); // optional: hide if not needed
    setTimeout(() => {
        const group_btn = frm.custom_buttons[__('Material Request')];
        if (group_btn) {
            group_btn.css({ 'background-color': '#056936', 'color': 'white' });
            group_btn.prepend('<i class="fa fa-cubes" style="margin-right: 5px;"></i>');
        }
    }, 0);

    
},
 custom_procure_ready_fabric(frm) {
        frm.refresh();
    }
});

frappe.ui.form.on("Sales Order Item", {

    qty(frm, cdt, cdn) {
        calculate_b_qty(frm, cdt, cdn);
    },

    custom_b_qty_percent(frm, cdt, cdn) {
        calculate_b_qty(frm, cdt, cdn);
    },

});

function calculate_b_qty(frm, cdt, cdn) {
    const row = locals[cdt][cdn];

    const qty     = flt(row.qty);
    const percent = flt(row.custom_b_qty_percent);

    const b_qty  = flt((qty * percent) / 100, precision("custom_b_qty", row));
    const ab_qty = flt(qty + b_qty, precision("custom_ab_qty", row));

    frappe.model.set_value(cdt, cdn, "custom_b_qty",  b_qty);
    frappe.model.set_value(cdt, cdn, "custom_ab_qty", ab_qty);
}

function create_material_request_for_knitting_service(frm){
    let dialog = new frappe.ui.Dialog({
                title: __('Create Service Material Request'),
                fields: [
                    {
                        fieldtype: "Date",
                        fieldname: "schedule_date",
                        label: __("Required By Date"),
                        reqd: 1,
                        default: frappe.datetime.add_days(frappe.datetime.nowdate(), 7)
                    }
                ],
                primary_action_label: __("Create"),
                primary_action(values) {
                    dialog.hide();
                    frappe.call({
                        method: "cut_to_pack.cut_to_pack.overrides.create_material_request_for_knitting_service.create_material_request_for_knitting_service",
                        args: {
                            sales_order    : frm.doc.name,
                            schedule_date  : values.schedule_date
                        },
                        freeze: true,
                        freeze_message: __("Creating Material Request..."),
                        callback(r) {
                            if (r.message) {
                                frappe.set_route("Form", r.message.doctype, r.message.name);
                            }
                        }
                    });
                }
            });
            dialog.show();
}

function create_material_request_for_ready_fabric(frm){
    let dialog = new frappe.ui.Dialog({
                title: __('Create Ready Fabric Material Request'),
                fields: [
                    {
                        fieldtype: "Date",
                        fieldname: "schedule_date",
                        label: __("Required By Date"),
                        reqd: 1,
                        default: frappe.datetime.add_days(frappe.datetime.nowdate(), 7)
                    }
                ],
                primary_action_label: __("Create"),
                primary_action(values) {
                    dialog.hide();
                    frappe.call({
                        method: "cut_to_pack.cut_to_pack.overrides.create_material_request_for_ready_fabric.create_material_request_for_ready_fabric",
                        args: {
                            sales_order    : frm.doc.name,
                            schedule_date  : values.schedule_date
                        },
                        freeze: true,
                        freeze_message: __("Creating Material Request..."),
                        callback(r) {
                            if (r.message) {
                                frappe.set_route("Form", r.message.doctype, r.message.name);
                            }
                        }
                    });
                }
            });
            dialog.show();
}


function create_material_request_for_dyeing_service(frm){
    let dialog = new frappe.ui.Dialog({
                title: __('Create Service Material Request'),
                fields: [
                    {
                        fieldtype: "Date",
                        fieldname: "schedule_date",
                        label: __("Required By Date"),
                        reqd: 1,
                        default: frappe.datetime.add_days(frappe.datetime.nowdate(), 7)
                    }
                ],
                primary_action_label: __("Create"),
                primary_action(values) {
                    dialog.hide();
                    frappe.call({
                        method: "cut_to_pack.cut_to_pack.overrides.create_material_request_for_dyeing_service.create_material_request_for_dyeing_service",
                        args: {
                            sales_order    : frm.doc.name,
                            schedule_date  : values.schedule_date
                        },
                        freeze: true,
                        freeze_message: __("Creating Material Request..."),
                        callback(r) {
                            if (r.message) {
                                frappe.set_route("Form", r.message.doctype, r.message.name);
                            }
                        }
                    });
                }
            });
            dialog.show();
}

function create_material_request_for_fabric(frm){
    let dialog = new frappe.ui.Dialog({
                title: __('Create Fabric Material Request'),
                fields: [
                    {
                        fieldtype: "Date",
                        fieldname: "schedule_date",
                        label: __("Required By Date"),
                        reqd: 1,
                        default: frappe.datetime.add_days(frappe.datetime.nowdate(), 7)
                    }
                ],
                primary_action_label: __("Create"),
                primary_action(values) {
                    dialog.hide();
                    frappe.call({
                        method: "cut_to_pack.cut_to_pack.overrides.create_material_request_for_fabric.create_material_request_for_fabric",
                        args: {
                            sales_order    : frm.doc.name,
                            schedule_date  : values.schedule_date
                        },
                        freeze: true,
                        freeze_message: __("Creating Material Request..."),
                        callback(r) {
                            if (r.message) {
                                frappe.set_route("Form", r.message.doctype, r.message.name);
                            }
                        }
                    });
                }
            });
            dialog.show();
}


function create_material_request_for_yarn_dyeing(frm){
    let dialog = new frappe.ui.Dialog({
                title: __('Create Yarn Dyeing Material Request'),
                fields: [
                    {
                        fieldtype: "Date",
                        fieldname: "schedule_date",
                        label: __("Required By Date"),
                        reqd: 1,
                        default: frappe.datetime.add_days(frappe.datetime.nowdate(), 7)
                    }
                ],
                primary_action_label: __("Create"),
                primary_action(values) {
                    dialog.hide();
                    frappe.call({
                        method: "cut_to_pack.cut_to_pack.overrides.create_material_request_for_yarn_dyeing.create_material_request_for_yarn_dyeing",
                        args: {
                            sales_order    : frm.doc.name,
                            schedule_date  : values.schedule_date
                        },
                        freeze: true,
                        freeze_message: __("Creating Material Request..."),
                        callback(r) {
                            if (r.message) {
                                frappe.set_route("Form", r.message.doctype, r.message.name);
                            }
                        }
                    });
                }
            });
            dialog.show();
}
// ============================================================
// Frappe Client Script — Sales Order
// DocType: Sales Order
// Purpose: Create Material Request for Fabric from Cost Sheet
// ============================================================

// ─────────────────────────────────────────────────────────────
// Ask user for schedule_date then create the MR
// ─────────────────────────────────────────────────────────────
function create_material_request_for_accessories(frm) {
    const dialog = new frappe.ui.Dialog({
        title:  __("Create Material Request (Accessories)"),
        fields: [
            {
                fieldtype:  "Date",
                fieldname:  "schedule_date",
                label:      __("Schedule Date"),
                reqd:       1,
                default:    frappe.datetime.add_days(frappe.datetime.nowdate(), 7)
            }
        ],
        primary_action_label: __("Create"),
        primary_action(values) {
            dialog.hide();
            call_create_accessories_mr(frm, values.schedule_date);
        }
    });

    dialog.show();
}

function create_material_request_for_other_accessories(frm) {
    const dialog = new frappe.ui.Dialog({
        title:  __("Create Material Request (Other Accessories)"),
        fields: [
            {
                fieldtype:  "Date",
                fieldname:  "schedule_date",
                label:      __("Schedule Date"),
                reqd:       1,
                default:    frappe.datetime.add_days(frappe.datetime.nowdate(), 7)
            }
        ],
        primary_action_label: __("Create"),
        primary_action(values) {
            dialog.hide();
            call_create_other_accessories_mr(frm, values.schedule_date);
        }
    });

    dialog.show();
}
// ─────────────────────────────────────────────────────────────
// Call whitelisted Python function
// ─────────────────────────────────────────────────────────────
function call_create_accessories_mr(frm, schedule_date) {
    frappe.dom.freeze(__("Creating Material Request..."));

    frappe.call({
        method: "cut_to_pack.cut_to_pack.overrides.create_material_request_for_accessories.create_material_request_for_accessories",
        // ↑ Replace "your_app" with your actual app name
        args: {
            sales_order:   frm.doc.name,
            schedule_date: schedule_date
        },
        callback(r) {
            frappe.dom.unfreeze();

            if (r.exc) return;

            const mr = r.message;
            if (!mr || !mr.name) return;

            frappe.show_alert({
                message:   __("Material Request {0} created with {1} line(s).", [
                    mr.name,
                    (mr.items || []).length
                ]),
                indicator: "green"
            }, 6);

            frappe.set_route("Form", r.message.doctype, r.message.name);
        },
        error() {
            frappe.dom.unfreeze();
        }
    });
}

function call_create_other_accessories_mr(frm, schedule_date) {
    frappe.dom.freeze(__("Creating Material Request For Other Accessories..."));

    frappe.call({
        method: "cut_to_pack.cut_to_pack.overrides.create_material_request_for_other_accessories.create_material_request_for_other_accessories",
        // ↑ Replace "your_app" with your actual app name
        args: {
            sales_order:   frm.doc.name,
            schedule_date: schedule_date
        },
        callback(r) {
            frappe.dom.unfreeze();

            if (r.exc) return;

            const mr = r.message;
            if (!mr || !mr.name) return;

            frappe.show_alert({
                message:   __("Material Request {0} created with {1} line(s).", [
                    mr.name,
                    (mr.items || []).length
                ]),
                indicator: "green"
            }, 6);

            frappe.set_route("Form", r.message.doctype, r.message.name);
        },
        error() {
            frappe.dom.unfreeze();
        }
    });
}





// ── Core function ─────────────────────────────────────────────────────────────
function trigger_size_range_generation(frm) {
	const article  = frm.doc.custom_article_no;
	const template = frm.doc.custom_size_range_template;
 
	// Both fields must be filled
	if (!article || !template) return;
 
	// Duplicate guard — same combination already generated this session
	const pair_key = `${article}||${template}`;
	if (!frm._generated_pairs) frm._generated_pairs = new Set();
 
	if (frm._generated_pairs.has(pair_key)) {
		frappe.show_alert({
			message : __("Rows for this Article + Template combination are already added."),
			indicator: "orange",
		}, 4);
		return;
	}
 
	// Call whitelisted Python method
	frappe.call({
		method: "cut_to_pack.cut_to_pack.overrides.generate_items_from_size_range.generate_items_from_size_range",
		args: {
			sales_order : frm.doc.name,
			article     : article,
			template    : template,
		},
		freeze        : true,
		freeze_message: __("Fetching sizes…"),
		callback(r) {
			if (!r || !r.message) return;
 
			const { rows, message } = r.message;
 
			if (!rows || !rows.length) {
				frappe.msgprint({
					title    : __("No Rows Returned"),
					message  : __("The Size Range Template returned no sizes."),
					indicator: "orange",
				});
				return;
			}
 
			// Remove fully empty rows (default blank row Frappe adds on load)
			purge_empty_rows(frm);
 
			// Append each size row into items child table
			rows.forEach(row => {
				const child = frm.add_child("items");
				frappe.model.set_value(child.doctype, child.name, {
					item_code   : row.item_code,
					custom_size : row.custom_size,
                    custom_color: row.custom_color,
					uom         : row.uom,
					qty         : row.qty,
				});
                frappe.db.get_value("Item", row.item_code, "custom_style", (item_data) => {
                    if (!item_data) return;
                    frappe.model.set_value(child.doctype, child.name, "custom_style", item_data.custom_style);
                });
			});
 
			frm.refresh_field("items");
 
			// Mark this combination as generated so it won't duplicate
			frm._generated_pairs.add(pair_key);
 
			frappe.show_alert({
				message  : message,
				indicator: "green",
			}, 5);
		},
	});
}
 
 
// ── Purge empty rows ──────────────────────────────────────────────────────────
/**
 * Removes rows from the Sales Order Items child table that are completely
 * empty (no item_code, no qty, no custom_size). This handles the default
 * blank row Frappe auto-inserts when the child table is first rendered.
 * Rows that have any meaningful data are left untouched.
 */
function purge_empty_rows(frm) {
	const empty_rows = (frm.doc.items || []).filter(row =>
		!row.item_code &&
		!row.custom_size &&
		flt(row.qty) === 0
	);
 
	empty_rows.forEach(row => {
		frm.get_field("items").grid.grid_rows_by_docname[row.name]?.remove();
	});
}
