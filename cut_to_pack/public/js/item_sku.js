// Client Script — DocType: Item
// Place this in:
//   cut_to_pack/cut_to_pack/public/js/item.js   (and register via hooks.py)
// OR paste directly into a Frappe Client Script record for DocType "Item".

frappe.ui.form.on("Item", {
	refresh(frm) {
		// Add the button above the custom_sku child table
		frm.add_custom_button(
			__("Create SKU Items"),
			() => open_sku_dialog(frm),
			// No group label → button appears directly on the toolbar
		);
	},
});

// ─────────────────────────────────────────────
//  Dialog + logic
// ─────────────────────────────────────────────

function open_sku_dialog(frm) {
	// Validate: child table must have at least one complete row
	const sku_rows = (frm.doc.custom_sku || []).filter(
		(r) => r.part_name && r.sku_no && r.color
	);

	if (!sku_rows.length) {
		frappe.msgprint({
			title   : __("No SKU Rows"),
			message : __("Please add at least one complete row in the SKU table (part_name, sku_no, color) before creating items."),
			indicator: "orange",
		});
		return;
	}

	const dialog = new frappe.ui.Dialog({
		title  : __("Create SKU Items"),
		fields : [
			{
				fieldtype : "HTML",
				options   :
					`<div class="sku-preview-info" style="
						background:#f0f4ff;border-left:4px solid #5b7de8;
						padding:10px 14px;border-radius:4px;margin-bottom:12px;
						font-size:13px;color:#444;">
						<b>${__("Items to be created:")}</b>&nbsp;${sku_rows.length}<br>
						<span style="color:#888;font-size:12px;">
							Format: <code>${frm.doc.item_code}-{sku_no}-{color}-{part_name}</code>
						</span>
					</div>`,
			},
			{
				label      : __("Item Group"),
				fieldname  : "item_group",
				fieldtype  : "Link",
				options    : "Item Group",
				reqd       : 1,
				placeholder: __("Select Item Group for new items"),
			},
		],
		primary_action_label: __("Create Items"),
		primary_action(values) {
			dialog.hide();
			call_create_sku_items(frm, sku_rows, values.item_group);
		},
	});

	dialog.show();
}

function call_create_sku_items(frm, sku_rows, item_group) {
	// Build a clean payload (only the three fields the server needs)
	const payload = sku_rows.map((r) => ({
		part_name: r.part_name,
		sku_no   : r.sku_no,
		color    : r.color,
	}));

	frappe.show_progress(__("Creating SKU Items"), 0, 100, __("Please wait…"));

	frappe.call({
		method  : "cut_to_pack.cut_to_pack.overrides.item_sku.create_sku_items",
		args    : {
			item_code : frm.doc.item_code,
			sku_rows  : JSON.stringify(payload),
			item_group: item_group,
		},
		freeze  : true,
		freeze_message: __("Creating SKU Items, please wait…"),
		callback(r) {
			frappe.hide_progress();

			if (!r.message) return;

			const { created = [], already_exist = [] } = r.message;

			show_result_dialog(created, already_exist);
		},
		error() {
			frappe.hide_progress();
		},
	});
}

function show_result_dialog(created, already_exist) {
	// Build HTML summary
	let html = "";

	if (created.length) {
		html += `
			<div style="margin-bottom:14px;">
				<div style="
					display:flex;align-items:center;gap:8px;
					font-weight:600;color:#2e7d32;font-size:14px;margin-bottom:8px;">
					<span style="font-size:18px;">✅</span>
					${__("{0} Item(s) Created Successfully", [created.length])}
				</div>
				<ul style="margin:0;padding-left:20px;font-size:13px;color:#333;">
					${created.map((c) => `<li style="margin-bottom:3px;">${frappe.utils.escape_html(c)}</li>`).join("")}
				</ul>
			</div>`;
	}

	if (already_exist.length) {
		html += `
			<div>
				<div style="
					display:flex;align-items:center;gap:8px;
					font-weight:600;color:#b45309;font-size:14px;margin-bottom:8px;">
					<span style="font-size:18px;">⚠️</span>
					${__("{0} Item(s) Already Exist", [already_exist.length])}
				</div>
				<ul style="margin:0;padding-left:20px;font-size:13px;color:#555;">
					${already_exist.map((c) => `<li style="margin-bottom:3px;">${frappe.utils.escape_html(c)}</li>`).join("")}
				</ul>
			</div>`;
	}

	if (!created.length && !already_exist.length) {
		html = `<p style="color:#888;">${__("No items were processed.")}</p>`;
	}

	const result_dialog = new frappe.ui.Dialog({
		title : __("SKU Items — Result"),
		fields: [{ fieldtype: "HTML", options: html }],
		primary_action_label: __("Close"),
		primary_action() { result_dialog.hide(); },
	});

	result_dialog.show();
}