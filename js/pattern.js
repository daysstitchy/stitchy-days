/* Stitchy Days: tick off rows as you crochet.
   Ticks are saved only in the visitor's own browser. */
(function () {
    var pattern = document.getElementById("written-pattern");
    if (!pattern) return;

    var storageKey = "stitchy-days:" + location.pathname.split("/").pop();
    var rowText = /^\s*((Rows?|Rounds?|Rnds?|R)\.?\s*\d|Side\s*\d|Foundation:)/i;
    var headingText = /^\s*(Rows?|Rounds?|Step)\s*\d/i;

    function load() {
        try { return JSON.parse(localStorage.getItem(storageKey)) || []; }
        catch (e) { return []; }
    }

    function save(list) {
        try { localStorage.setItem(storageKey, JSON.stringify(list)); }
        catch (e) { /* storage is off: ticks still work until the page closes */ }
    }

    // Find what to tick: headings such as "Round 2" or "Step 1", then rows such as
    // "R2: ..."; a part with neither gets one tick box on its own heading.
    var notAStep = /before you start|how to make an|tip|ideas|share your/i;
    var found = [];
    pattern.querySelectorAll(".pattern-step").forEach(function (step) {
        var title = step.querySelector("h3");
        if (title && notAStep.test(title.textContent)) return;
        var before = found.length;
        var underTickedHeading = false;
        step.querySelectorAll("h4, p, li").forEach(function (el) {
            if (el.tagName === "H4") {
                underTickedHeading = headingText.test(el.textContent);
                if (underTickedHeading) found.push(el);
            } else if (!underTickedHeading && rowText.test(el.textContent)
                && !el.closest(".pattern-video-tip") && !el.querySelector("p, li")) {
                found.push(el);
            }
        });
        if (title && found.length === before) found.push(title);
    });
    if (!found.length) return;

    // Name each row by its words, so ticks survive small page edits.
    var seen = {};
    var rows = found.map(function (el) {
        var words = el.textContent.replace(/\s+/g, " ").trim().slice(0, 80);
        seen[words] = (seen[words] || 0) + 1;
        return { el: el, id: words + "#" + seen[words], label: words.slice(0, 60) };
    });

    var done = load();

    var bar = document.createElement("div");
    bar.className = "pattern-progress";
    var count = document.createElement("span");
    count.setAttribute("aria-live", "polite");
    var reset = document.createElement("button");
    reset.type = "button";
    reset.textContent = "Start again";
    bar.appendChild(count);
    bar.appendChild(reset);

    function update() {
        var n = rows.filter(function (r) { return r.box.checked; }).length;
        count.textContent = n === 0
            ? "Tick each step as you finish it. Your place is saved on this device."
            : n === rows.length
                ? "All " + n + " steps done. Well done!"
                : n + " of " + rows.length + " steps done";
        reset.hidden = n === 0;
    }

    rows.forEach(function (r) {
        r.box = document.createElement("input");
        r.box.type = "checkbox";
        r.box.className = "row-check";
        r.box.setAttribute("aria-label", "Done: " + r.label);
        r.box.checked = done.indexOf(r.id) !== -1;
        r.el.classList.add("has-row-check");
        r.el.classList.toggle("is-done", r.box.checked);
        r.el.insertBefore(r.box, r.el.firstChild);
        r.box.addEventListener("change", function () {
            r.el.classList.toggle("is-done", r.box.checked);
            save(rows.filter(function (x) { return x.box.checked; }).map(function (x) { return x.id; }));
            update();
        });
    });

    reset.addEventListener("click", function () {
        rows.forEach(function (r) {
            r.box.checked = false;
            r.el.classList.remove("is-done");
        });
        save([]);
        update();
    });

    var header = pattern.querySelector(".pattern-written-header");
    if (header) header.insertAdjacentElement("afterend", bar);
    else pattern.insertBefore(bar, pattern.firstChild);
    update();
})();
