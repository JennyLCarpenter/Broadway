(function () {
  "use strict";

  var STORAGE_KEY = "jobTrackerEntries";

  // DOM elements
  var form = document.getElementById("entry-form");
  var companyInput = document.getElementById("company");
  var positionInput = document.getElementById("position");
  var appliedNotesGroup = document.getElementById("applied-notes-group");
  var skippedNotesGroup = document.getElementById("skipped-notes-group");
  var appliedNotes = document.getElementById("applied-notes");
  var skippedNotes = document.getElementById("skipped-notes");
  var submitBtn = document.getElementById("submit-btn");
  var cancelBtn = document.getElementById("cancel-btn");
  var formTitle = document.getElementById("form-title");
  var filterSelect = document.getElementById("filter");
  var entriesContainer = document.getElementById("entries-container");
  var emptyMessage = document.getElementById("empty-message");

  var editingId = null;

  // --- Data persistence ---

  function loadEntries() {
    try {
      var data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  }

  function saveEntries(entries) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  }

  // --- Radio helpers ---

  function getAppliedValue() {
    var radios = document.querySelectorAll('input[name="applied"]');
    for (var i = 0; i < radios.length; i++) {
      if (radios[i].checked) return radios[i].value;
    }
    return "yes";
  }

  function setAppliedValue(val) {
    var radios = document.querySelectorAll('input[name="applied"]');
    for (var i = 0; i < radios.length; i++) {
      radios[i].checked = radios[i].value === val;
    }
  }

  // --- Toggle notes fields based on applied selection ---

  function updateNotesVisibility() {
    var applied = getAppliedValue();
    if (applied === "yes") {
      appliedNotesGroup.classList.remove("hidden");
      skippedNotesGroup.classList.add("hidden");
    } else {
      appliedNotesGroup.classList.add("hidden");
      skippedNotesGroup.classList.remove("hidden");
    }
  }

  var radios = document.querySelectorAll('input[name="applied"]');
  for (var i = 0; i < radios.length; i++) {
    radios[i].addEventListener("change", updateNotesVisibility);
  }

  // --- Render entries ---

  function renderEntries() {
    var entries = loadEntries();
    var filterValue = filterSelect.value;

    var filtered = entries.filter(function (entry) {
      if (filterValue === "applied") return entry.applied;
      if (filterValue === "skipped") return !entry.applied;
      return true;
    });

    entriesContainer.innerHTML = "";

    if (filtered.length === 0) {
      var msg = entries.length === 0
        ? "No entries yet. Add your first job above!"
        : "No entries match this filter.";
      emptyMessage.textContent = msg;
      entriesContainer.appendChild(emptyMessage);
      emptyMessage.classList.remove("hidden");
      return;
    }

    filtered.forEach(function (entry) {
      var card = document.createElement("div");
      card.className = "entry-card " + (entry.applied ? "applied" : "skipped");

      var notes = entry.applied ? entry.appliedNotes : entry.skippedNotes;
      var notesHtml = "";
      if (notes) {
        var label = entry.applied ? "Notes" : "Reason skipped";
        notesHtml =
          '<div class="entry-notes"><strong>' +
          label +
          ":</strong> " +
          escapeHtml(notes) +
          "</div>";
      }

      var dateStr = new Date(entry.createdAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });

      card.innerHTML =
        '<div class="entry-header">' +
        '  <div class="entry-info">' +
        "    <h3>" +
        escapeHtml(entry.company) +
        "</h3>" +
        '    <span class="position">' +
        escapeHtml(entry.position) +
        "</span>" +
        "  </div>" +
        '  <span class="entry-badge ' +
        (entry.applied ? "badge-applied" : "badge-skipped") +
        '">' +
        (entry.applied ? "Applied" : "Skipped") +
        "</span>" +
        "</div>" +
        notesHtml +
        '<div class="entry-date">Added ' +
        dateStr +
        "</div>" +
        '<div class="entry-actions">' +
        '  <button class="btn-edit" data-id="' +
        entry.id +
        '">Edit</button>' +
        '  <button class="btn-delete" data-id="' +
        entry.id +
        '">Delete</button>' +
        "</div>";

      entriesContainer.appendChild(card);
    });
  }

  function escapeHtml(str) {
    var div = document.createElement("div");
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
  }

  // --- Form submission ---

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    var applied = getAppliedValue() === "yes";
    var entry = {
      id: editingId || Date.now().toString(),
      company: companyInput.value.trim(),
      position: positionInput.value.trim(),
      applied: applied,
      appliedNotes: applied ? appliedNotes.value.trim() : "",
      skippedNotes: !applied ? skippedNotes.value.trim() : "",
      createdAt: editingId ? getEntryDate(editingId) : new Date().toISOString(),
    };

    var entries = loadEntries();

    if (editingId) {
      entries = entries.map(function (e) {
        return e.id === editingId ? entry : e;
      });
      editingId = null;
    } else {
      entries.unshift(entry);
    }

    saveEntries(entries);
    resetForm();
    renderEntries();
  });

  function getEntryDate(id) {
    var entries = loadEntries();
    for (var i = 0; i < entries.length; i++) {
      if (entries[i].id === id) return entries[i].createdAt;
    }
    return new Date().toISOString();
  }

  // --- Edit and Delete ---

  entriesContainer.addEventListener("click", function (e) {
    var target = e.target;
    if (target.classList.contains("btn-delete")) {
      var id = target.getAttribute("data-id");
      var entries = loadEntries().filter(function (entry) {
        return entry.id !== id;
      });
      saveEntries(entries);
      if (editingId === id) resetForm();
      renderEntries();
    }

    if (target.classList.contains("btn-edit")) {
      var id = target.getAttribute("data-id");
      var entries = loadEntries();
      var entry = null;
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].id === id) {
          entry = entries[i];
          break;
        }
      }
      if (!entry) return;

      editingId = entry.id;
      companyInput.value = entry.company;
      positionInput.value = entry.position;
      setAppliedValue(entry.applied ? "yes" : "no");
      appliedNotes.value = entry.appliedNotes || "";
      skippedNotes.value = entry.skippedNotes || "";
      updateNotesVisibility();

      formTitle.textContent = "Edit Entry";
      submitBtn.textContent = "Save Changes";
      cancelBtn.classList.remove("hidden");

      form.scrollIntoView({ behavior: "smooth" });
    }
  });

  // --- Cancel edit ---

  cancelBtn.addEventListener("click", function () {
    resetForm();
  });

  // --- Reset form ---

  function resetForm() {
    editingId = null;
    form.reset();
    setAppliedValue("yes");
    updateNotesVisibility();
    formTitle.textContent = "Add New Entry";
    submitBtn.textContent = "Add Entry";
    cancelBtn.classList.add("hidden");
  }

  // --- Filter ---

  filterSelect.addEventListener("change", renderEntries);

  // --- Init ---

  updateNotesVisibility();
  renderEntries();
})();
