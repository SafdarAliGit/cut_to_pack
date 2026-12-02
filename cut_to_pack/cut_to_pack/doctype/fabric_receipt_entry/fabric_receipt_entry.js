// Copyright (c) 2026, Safdar Ali and contributors
// For license information, please see license.txt

const FRE_METHOD = "cut_to_pack.cut_to_pack.doctype.fabric_receipt_entry.fabric_receipt_entry";
const KG_TO_LBS = 2.2046;

frappe.ui.form.on("Fabric Receipt Entry", {
	setup(frm) {
		frm.set_query("fabric_item", () => ({
			filters: { item_group: "Fabric" },
		}));

		// only batches of the selected yarn item that have stock in the source warehouse
		frm.set_query("batch", "yarn_items", (doc, cdt, cdn) => {
			const row = locals[cdt][cdn];
			if (!row.yarn_item || !row.source_warehouse) {
				frappe.throw(__("Please select Source Warehouse and Yarn Item first."));
			}
			return {
				query: "erpnext.controllers.queries.get_batch_no",
				filters: {
					item_code: row.yarn_item,
					warehouse: row.source_warehouse,
				},
			};
		});
	},

	onload(frm) {
		if (frm.doc.docstatus === 0) {
			frappe.call({
				method: `${FRE_METHOD}.get_knitting_wastage_percentage`,
				callback(r) {
					if (flt(r.message) !== flt(frm.doc.knitting_wastage_percentage)) {
						frm.set_value("knitting_wastage_percentage", flt(r.message));
					}
				},
			});
		}
	},

	fabric_qty(frm) {
		calculate_all_rows(frm);
	},

	knitting_wastage_percentage(frm) {
		calculate_all_rows(frm);
	},
});

frappe.ui.form.on("Fabric Receipt Entry Item", {
	ratio(frm, cdt, cdn) {
		calculate_row_qty(frm, cdt, cdn);
	},

	yarn_item(frm, cdt, cdn) {
		frappe.model.set_value(cdt, cdn, "batch", "");
	},

	source_warehouse(frm, cdt, cdn) {
		frappe.model.set_value(cdt, cdn, "batch", "");
	},

	batch(frm, cdt, cdn) {
		const row = locals[cdt][cdn];
		if (!row.batch || !row.source_warehouse) {
			frappe.model.set_value(cdt, cdn, "available_qty", 0);
			return;
		}
		frappe.call({
			method: `${FRE_METHOD}.get_available_qty`,
			args: { batch: row.batch, warehouse: row.source_warehouse, item_code: row.yarn_item },
			callback(r) {
				frappe.model.set_value(cdt, cdn, "available_qty", flt(r.message)).then(() => {
					check_available_qty(cdt, cdn);
				});
			},
		});
	},
});

function calculate_qty(fabric_qty, ratio, wastage) {
	fabric_qty = flt(fabric_qty);
	return flt((fabric_qty * flt(ratio) / 100) * KG_TO_LBS + (fabric_qty * flt(wastage) / 100), 3);
}

function calculate_row_qty(frm, cdt, cdn) {
	const row = locals[cdt][cdn];
	const qty = calculate_qty(frm.doc.fabric_qty, row.ratio, frm.doc.knitting_wastage_percentage);
	frappe.model.set_value(cdt, cdn, "qty", qty).then(() => check_available_qty(cdt, cdn));
}

function calculate_all_rows(frm) {
	(frm.doc.yarn_items || []).forEach((row) => calculate_row_qty(frm, row.doctype, row.name));
}

function check_available_qty(cdt, cdn) {
	const row = locals[cdt][cdn];
	if (row.batch && flt(row.qty) > flt(row.available_qty)) {
		frappe.show_alert({
			message: __("Row #{0}: Qty {1} exceeds Available Qty {2} in Batch {3}", [
				row.idx, row.qty, row.available_qty, row.batch,
			]),
			indicator: "orange",
		});
	}
}
