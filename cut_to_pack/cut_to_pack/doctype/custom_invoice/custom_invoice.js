// Copyright (c) 2026, Safdar Ali and contributors
// For license information, please see license.txt

{% include 'erpnext/selling/sales_common.js' %};

// The included sales_common.js (and the taxes-and-charges-template snippet it
// pulls in) hardcode `cur_frm.cscript.tax_table = "Sales Taxes and Charges"`.
// Custom Invoice uses its own renamed child table, so point it there instead —
// this is what wires up the tax row (rate/tax_amount/row_id) change triggers
// in erpnext's TransactionController to the correct child doctype.
cur_frm.cscript.tax_table = "Custom Invoice Taxes and Charges";

frappe.provide("erpnext.selling");

frappe.ui.form.on("Custom Invoice", {
	setup(frm) {
		frm.set_df_property("packed_items", "cannot_add_rows", true);
		frm.set_df_property("packed_items", "cannot_delete_rows", true);
	},
});

frappe.ui.form.on("Custom Invoice Item", {
	expense_account(frm, cdt, cdn) {
		const d = locals[cdt][cdn];
		frm.update_in_all_rows("items", "expense_account", d.expense_account);
	},
	cost_center(frm, cdt, cdn) {
		const d = locals[cdt][cdn];
		frm.update_in_all_rows("items", "cost_center", d.cost_center);
	},
});

erpnext.selling.CustomInvoiceController = class CustomInvoiceController extends (
	erpnext.selling.SellingController
) {
	refresh(doc, dt, dn) {
		super.refresh(doc, dt, dn);

		const me = this;

		if (this.frm.doc.docstatus === 0) {
			this.frm.add_custom_button(
				__("Packing List"),
				function () {
					erpnext.utils.map_current_doc({
						method:
							"cut_to_pack.cut_to_pack.doctype.custom_invoice.custom_invoice.make_custom_invoice_from_packing_list",
						source_doctype: "Packing List",
						target: me.frm,
						date_field: "date",
						setters: {
							sales_order: undefined,
						},
						get_query_filters: {
							docstatus: 1,
						},
					});
				},
				__("Get Items From")
			);
		}
	}
};

cur_frm.script_manager.make(erpnext.selling.CustomInvoiceController);
