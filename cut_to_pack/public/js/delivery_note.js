frappe.ui.form.on("Delivery Note", {
	refresh(frm) {
		if (
			!frm.doc.is_return
			&& (frm.doc.status != "Closed" || frm.is_new())
			&& frm.has_perm("write")
			&& frappe.model.can_read("Packing List")
			&& frm.doc.docstatus === 0
		) {
			frm.add_custom_button(
				__("Packing List"),
				function () {
					if (!frm.doc.customer) {
						frappe.throw({
							title: __("Mandatory"),
							message: __("Please Select a Customer"),
						});
					}

					erpnext.utils.map_current_doc({
						method: "cut_to_pack.cut_to_pack.doctype.packing_list.packing_list.make_delivery_note",
						source_doctype: "Packing List",
						target: frm,
						setters: {
							customer: frm.doc.customer,
						},
						get_query_filters: {
							docstatus: 1,
							status: "Not Delivered",
						},
					});
				},
				__("Get Items From")
			);
		}
	},
});
