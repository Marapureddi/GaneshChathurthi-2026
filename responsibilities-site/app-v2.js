(function () {
  const initialData = {
    people: ["Ravi", "Sudheer", "Uday", "Srinu", "Vivek", "Jaydeep Takker"],
    tasks: [
      [1,"Permissions","Get neighbor families approval",[]],
      [2,"Permissions","Get HOA permission",["Ravi"]],
      [3,"Permissions","Township permit and 3-day insurance",["Sudheer"]],
      [4,"Ganesh Murthi","Select and buy Ganesh Murthi",["Uday"]],
      [5,"Decorations","Plan, buy and decorate",[]],
      [6,"Food","Plan menu, sponsors and serving",[]],
      [7,"Sponsorship","Contact local vendors and sponsors",[]],
      [8,"Priest","Confirm North and South Indian priests",[]],
      [9,"Treasury","Collect contributions and track expenses",["Srinu","Vivek"]],
      [10,"Cultural Activities","Plan skits, dances and songs",["Jaydeep Takker"]]
    ].map(([id,category,title,owners]) => ({id,category,title,owners,status:"Not Started",deadline:"",notes:""}))
  };
  const localKey = "ganeshResponsibilities2026";
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const esc = value => String(value ?? "").replace(/[&<>"']/g, character => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[character]));
  const clone = value => JSON.parse(JSON.stringify(value));
  let data = (() => { try { return JSON.parse(localStorage.getItem(localKey)) || clone(initialData); } catch { return clone(initialData); } })();
  let editor = true;

  data.tasks = (data.tasks || []).map(task => ({deadline:"",notes:"",...task}));
  data.people = data.people || [];

  function toast(message, error = false) {
    const element = $("#toast");
    element.textContent = message;
    element.classList.toggle("error-toast", error);
    element.classList.add("show");
    setTimeout(() => element.classList.remove("show"), 2400);
  }
  function displayDate(value) {
    if (!value) return "Not set";
    return new Date(`${value}T00:00:00`).toLocaleDateString("en-US", {month:"short",day:"numeric",year:"numeric"});
  }
  function slug(value) { return value.toLowerCase().replaceAll(" ", "-"); }
  function saveLocal() { localStorage.setItem(localKey, JSON.stringify(data)); }

  async function syncAll(message) {
    saveLocal();
    render();
    if (!window.sharedDatabase?.enabled) { toast(`${message} (saved on this device)`); return; }
    try {
      await Promise.all([
        ...data.people.map(name => sharedDatabase.upsert("people", {name}, "name")),
        ...data.tasks.map(task => sharedDatabase.upsert("responsibilities", {
          id: task.id, category: task.category, title: task.title, owners: task.owners,
          status: task.status, deadline: task.deadline || null, notes: task.notes || "",
          updated_at: new Date().toISOString()
        }))
      ]);
      toast(message);
    } catch (error) { toast(`Saved locally; database sync failed: ${error.message}`, true); }
  }

  function render() {
    const query = $("#searchInput").value.toLowerCase();
    const status = $("#statusFilter").value;
    const tasks = data.tasks.filter(task =>
      (status === "All" || task.status === status) &&
      `${task.category} ${task.title} ${task.owners.join(" ")} ${task.deadline} ${task.notes}`.toLowerCase().includes(query)
    );
    $("#taskList").innerHTML = tasks.length ? tasks.map(task => `
      <article class="task-card task-card-v2">
        <div class="task-main"><span>${esc(task.category)}</span><h3>${esc(task.title)}</h3>${task.notes ? `<span>${esc(task.notes)}</span>` : ""}</div>
        <div class="assignees"><span class="assignees-label">Responsible</span><div class="assignee-list">${task.owners.length ? task.owners.map(name => `<span class="person-pill">${esc(name)}</span>`).join("") : '<span class="unassigned">Not assigned</span>'}</div></div>
        <div class="deadline"><span class="assignees-label">Deadline</span><strong>${esc(displayDate(task.deadline))}</strong></div>
        <span class="status ${slug(task.status)}">${esc(task.status)}</span>
        <button class="icon-button" data-edit-task="${task.id}" aria-label="Edit ${esc(task.title)}">✎</button>
      </article>`).join("") : '<div class="empty">No responsibilities match this view.</div>';
    $$(".editor-only").forEach(element => element.classList.remove("hidden"));
    $("#editorNotice").classList.remove("hidden");
    $("#editorNotice").textContent = sharedDatabase?.enabled
      ? "Everyone can add or update responsibilities. Changes are shared with the community."
      : "Database setup is pending. Changes currently save only on this device.";
  }

  function field(label, name, type="text", value="", options=[]) {
    if (type === "select") return `<label class="field">${label}<select name="${name}" required>${options.map(option => `<option ${option === value ? "selected" : ""}>${esc(option)}</option>`).join("")}</select></label>`;
    if (type === "textarea") return `<label class="field">${label}<textarea name="${name}">${esc(value)}</textarea></label>`;
    return `<label class="field">${label}<input name="${name}" type="${type}" value="${esc(value)}" required></label>`;
  }
  function ownerPicker(selected=[]) {
    return `<fieldset class="people-picker"><legend>Responsible person(s)</legend>${data.people.length ? data.people.map(name => `<label class="person-check"><input type="checkbox" name="owners" value="${esc(name)}" ${selected.includes(name) ? "checked" : ""}> ${esc(name)}</label>`).join("") : '<p class="unassigned">Add people using Manage people first.</p>'}</fieldset>`;
  }
  function peopleContent() {
    return `<div class="people-list">${data.people.length ? data.people.map(name => `<div class="person-row"><span>${esc(name)}</span><button type="button" class="remove-button" data-remove-person="${esc(name)}">Remove</button></div>`).join("") : '<p class="unassigned">No people added yet.</p>'}</div>${field("Add a person", "name")}`;
  }
  function openDialog(type, item=null) {
    const dialog = $("#dialog");
    dialog.dataset.type = type;
    dialog.dataset.id = item?.id || "";
    $("#formError").textContent = "";
    const configs = {
      people: ["Manage people", peopleContent(), "Add person"],
      task: [item ? "Edit responsibility" : "Add responsibility",
        field("Category","category","text",item?.category || "") +
        field("Task / responsibility","title","text",item?.title || "") +
        ownerPicker(item?.owners || []) +
        field("Status","status","select",item?.status || "Not Started",["Not Started","In Progress","Waiting","Done"]) +
        `<label class="field">Deadline<input name="deadline" type="date" value="${esc(item?.deadline || "")}"></label>` +
        field("Notes / next step","notes","textarea",item?.notes || ""),
        item ? "Save changes" : "Add task"]
    };
    const config = configs[type];
    $("#dialogTitle").textContent = config[0];
    $("#dialogContent").innerHTML = config[1];
    $("#saveButton").textContent = config[2];
    dialog.showModal();
  }

  $("#dialogForm").addEventListener("submit", async event => {
    event.preventDefault();
    const type = $("#dialog").dataset.type;
    const form = new FormData(event.target);
    const values = Object.fromEntries(form);
    if (type === "people") {
      const name = (values.name || "").trim();
      if (!name) { $("#formError").textContent = "Enter a name."; return; }
      if (data.people.some(person => person.toLowerCase() === name.toLowerCase())) { $("#formError").textContent = "That person is already listed."; return; }
      data.people.push(name); data.people.sort((a,b) => a.localeCompare(b));
      await syncAll("Person added"); openDialog("people"); return;
    }
    if (type === "task") {
      const task = {category:values.category.trim(),title:values.title.trim(),owners:form.getAll("owners"),status:values.status,deadline:values.deadline || "",notes:(values.notes || "").trim()};
      const id = Number($("#dialog").dataset.id);
      if (id) data.tasks[data.tasks.findIndex(item => item.id === id)] = {...data.tasks.find(item => item.id === id), ...task};
      else data.tasks.push({...task, id:Date.now()});
      $("#dialog").close(); await syncAll(id ? "Responsibility updated" : "Responsibility added");
    }
  });

  document.addEventListener("click", async event => {
    const button = event.target.closest("button"); if (!button) return;
    if (button.dataset.open) openDialog(button.dataset.open);
    if (button.dataset.close !== undefined) $("#dialog").close();
    if (button.dataset.editTask) openDialog("task", data.tasks.find(task => task.id === Number(button.dataset.editTask)));
    if (button.dataset.removePerson) {
      const name = button.dataset.removePerson;
      if (confirm(`Remove ${name} from the people list and assignments?`)) {
        data.people = data.people.filter(person => person !== name);
        data.tasks.forEach(task => task.owners = task.owners.filter(person => person !== name));
        if (sharedDatabase?.enabled) try { await sharedDatabase.remove("people", "name", name); } catch (error) { toast(error.message, true); }
        await syncAll("Person removed"); openDialog("people");
      }
    }
  });

  async function initialize() {
    if (sharedDatabase?.enabled) {
      try {
        const [people, tasks] = await Promise.all([sharedDatabase.list("people","name.asc"), sharedDatabase.list("responsibilities","id.asc")]);
        if (!people.length && !tasks.length) await syncAll("Existing responsibilities moved to the shared database");
        else {
          data = {people:people.map(person => person.name), tasks:tasks.map(task => ({...task,deadline:task.deadline || "",owners:task.owners || []}))};
          saveLocal();
        }
      } catch (error) { toast(`Could not load shared data: ${error.message}`, true); }
    }
    render();
  }
  $("#searchInput").addEventListener("input", render);
  $("#statusFilter").addEventListener("change", render);
  initialize();
})();
