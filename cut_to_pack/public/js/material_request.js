/**
 * Material Request — Custom "Create PO" Button
 *
 * Placement : Frappe Client Script on doctype "Material Request"
 *
 * Logic:
 *   1. Validate the MR is submitted.
 *   2. Check for items missing custom_supplier_name → confirm-skip dialog.
 *   3. Call whitelisted Python method.
 *   4. Show a summary dialog of every PO created, with clickable links.
 */

frappe.ui.form.on("Material Request", {

	// ── Refresh: show button only on submitted docs ──────────────────────────
	refresh(frm) {
		if (frm.doc.docstatus === 1) {
			frm.add_custom_button(
				__("Create PO"),
				() => mr_create_po_clicked(frm),
				__("Create")          // button group (optional – remove if you want it at top level)
			);
		}
	},
});


// ── Main handler ─────────────────────────────────────────────────────────────
async function mr_create_po_clicked(frm) {

	// 1. Gather rows missing a supplier
	const all_items   = frm.doc.items || [];
	const missing     = all_items.filter(r => !r.custom_supplier_name || !r.custom_supplier_name.trim());
	const has_valid   = all_items.some(r => r.custom_supplier_name && r.custom_supplier_name.trim());

	// Edge-case: ALL rows are missing supplier
	if (!has_valid) {
		frappe.msgprint({
			title:   __("No Supplier Found"),
			message: __("None of the items have a <b>Supplier Name</b> filled in. "
			           + "Please add suppliers before creating Purchase Orders."),
			indicator: "red",
		});
		return;
	}

	// 2. If some rows are missing, ask the user whether to skip them
	if (missing.length > 0) {
		const item_list_html = missing
			.map(r => `<li><b>${r.item_code}</b> — Row ${r.idx}</li>`)
			.join("");

		const confirmed = await new Promise(resolve => {
			frappe.confirm(
				__(`The following {0} item(s) have no Supplier Name and will be <b>skipped</b>:<br>
				   <ul style="margin-top:8px">${item_list_html}</ul>
				   <br>Do you want to continue and create POs for the remaining items?`,
				   [missing.length]),
				() => resolve(true),
				() => resolve(false)
			);
		});

		if (!confirmed) return;
	}

	// 3. Call the whitelisted Python method
	frappe.dom.freeze(__("Creating Purchase Orders…"));

	let result;
	try {
		result = await frappe.call({
			method: "cut_to_pack.cut_to_pack.overrides.create_po_from_material_request.create_po_from_material_request",
			args:   { material_request: frm.doc.name },
			freeze: false,   // we're handling freeze manually
		});
	} catch (err) {
		frappe.dom.unfreeze();
		// frappe.call already shows server-side thrown errors via msgprint
		return;
	}

	frappe.dom.unfreeze();

	const data = result && result.message;
	if (!data) return;

	// 4. Build summary dialog
	show_po_summary_dialog(data);
}


// ── Summary dialog ────────────────────────────────────────────────────────────
function show_po_summary_dialog(data) {
	const { created, skipped_items } = data;

	if (!created || created.length === 0) {
		frappe.msgprint({
			title:     __("No POs Created"),
			message:   __("No Purchase Orders were created. Please check item suppliers."),
			indicator: "orange",
		});
		return;
	}

	// Build rows HTML
	const rows_html = created.map((po, idx) => `
		<tr style="border-bottom: 1px solid var(--border-color);">
			<td style="padding: 8px 12px; font-weight: 500; color: var(--text-muted);">
				${idx + 1}
			</td>
			<td style="padding: 8px 12px;">
				<a href="/app/purchase-order/${encodeURIComponent(po.po_name)}"
				   target="_blank"
				   style="color: var(--primary); font-weight: 600; text-decoration: none;">
					${frappe.utils.escape_html(po.po_name)}
				</a>
			</td>
			<td style="padding: 8px 12px;">
				${frappe.utils.escape_html(po.supplier)}
			</td>
			<td style="padding: 8px 12px; text-align: center;">
				<span style="
					background: var(--bg-green);
					color: var(--text-on-green);
					border-radius: 10px;
					padding: 2px 10px;
					font-size: 12px;
					font-weight: 600;
				">${po.items_count} item${po.items_count !== 1 ? "s" : ""}</span>
			</td>
		</tr>
	`).join("");

	const skipped_html = skipped_items > 0
		? `<p style="margin-top: 14px; color: var(--text-muted); font-size: 13px;">
			⚠️ ${skipped_items} item(s) were skipped because they had no Supplier Name.
		   </p>`
		: "";

	const dialog_body = `
		<div style="padding: 4px 0;">
			<p style="margin-bottom: 12px; color: var(--text-color);">
				<b>${created.length}</b> Purchase Order${created.length !== 1 ? "s" : ""} created successfully.
			</p>

			<table style="width: 100%; border-collapse: collapse; font-size: 13px;">
				<thead>
					<tr style="background: var(--subtle-fg); border-bottom: 2px solid var(--border-color);">
						<th style="padding: 8px 12px; text-align: left; color: var(--text-muted); font-weight: 600;">#</th>
						<th style="padding: 8px 12px; text-align: left; color: var(--text-muted); font-weight: 600;">PO Name</th>
						<th style="padding: 8px 12px; text-align: left; color: var(--text-muted); font-weight: 600;">Supplier</th>
						<th style="padding: 8px 12px; text-align: center; color: var(--text-muted); font-weight: 600;">Items</th>
					</tr>
				</thead>
				<tbody>
					${rows_html}
				</tbody>
			</table>

			${skipped_html}
		</div>
	`;

	const d = new frappe.ui.Dialog({
		title:  __("Purchase Orders Created"),
		fields: [
			{
				fieldtype: "HTML",
				fieldname: "summary_html",
				options:   dialog_body,
			},
		],
		primary_action_label: __("Open First PO"),
		primary_action() {
			const first = created[0];
			frappe.set_route("Form", "Purchase Order", first.po_name);
			d.hide();
		},
		secondary_action_label: __("Close"),
		secondary_action() {
			d.hide();
		},
	});

	d.show();
}