import { supabaseClient } from "./supabase-client.js";

document.addEventListener("DOMContentLoaded", loadCollaborators);

async function loadCollaborators() {
    const list = document.querySelector("[data-collaborator-list]");
    const status = document.querySelector("[data-collaborator-status]");
    if (!list) return;

    const { data, error } = await supabaseClient
        .from("collaborators")
        .select("name,website_url,logo_url,display_order")
        .eq("is_published", true)
        .order("display_order", { ascending: true })
        .order("name", { ascending: true });

    if (error) {
        console.error("Collaborators load failed:", error);
        list.replaceChildren();
        if (status) status.textContent = "";
        return;
    }

    // The public network contains only records published by an administrator.
    // Do not leave a hardcoded launch placeholder or an empty grid cell behind.
    const items = data || [];
    list.innerHTML = items.map(createCard).join("");
    list.hidden = !items.length;

    // Duplicate the same logo sequence once for a seamless, continuous marquee.
    // Clones are hidden from assistive technology and cannot receive keyboard focus.
    if (items.length > 1) {
        const duplicate = document.createElement("div");
        duplicate.className = "collaborator-marquee-copy";
        duplicate.setAttribute("aria-hidden", "true");
        duplicate.innerHTML = items.map(createCard).join("");
        duplicate.querySelectorAll("a").forEach(function (link) {
            link.setAttribute("tabindex", "-1");
        });
        list.appendChild(duplicate);
    }

    const marquee = list.closest("[data-collaborator-marquee]");
    if (marquee) {
        marquee.hidden = !items.length;
        marquee.addEventListener("pointerdown", function () {
            marquee.classList.add("is-interacting");
        });
        ["pointerup", "pointercancel", "pointerleave"].forEach(function (eventName) {
            marquee.addEventListener(eventName, function () {
                marquee.classList.remove("is-interacting");
            });
        });
    }
}

function createCard(item) {
    const content = '<img src="' + escapeAttribute(item.logo_url) + '" alt="' + escapeAttribute(item.name) + ' logo" loading="lazy"><span>' + escapeHtml(item.name) + '</span>';
    return item.website_url
        ? '<a class="collaborator-logo-card" href="' + escapeAttribute(item.website_url) + '" target="_blank" rel="noopener noreferrer">' + content + '</a>'
        : '<article class="collaborator-logo-card">' + content + '</article>';
}

function escapeHtml(value) {
    return String(value || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}
function escapeAttribute(value) { return escapeHtml(value); }