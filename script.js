// Minimal enhancements only: profile settings, year, copy-link, wallpaper
// palette and optional Discord presence. No framework, no dependencies, no tracking.
(function () {
  "use strict";

  // -------------------------------------------------------------------
  // DEFAULTS — these are the values used before you change Settings.
  // -------------------------------------------------------------------
  var DEFAULTS = {
    name: "Ellian06",
    handle: "@your-handle",
    location: "",
    bio: "[Short bio placeholder — write one or two sentences about who you are and what you like to make.]",
    status: "Placeholder status — edit me",
    initials: "Ellian06",
    avatarSrc: "assets/avatar-placeholder.svg",
    wallpaper: "assets/wallpaper-placeholder.png",
    settingsApi: "",
    discordId: "911594294073257995",
    connections: [
      { name: "GitHub", handle: "@your-handle", url: "" },
      { name: "Spotify", handle: "Your profile", url: "" },
      { name: "YouTube", handle: "Your channel", url: "" }
    ],
    projects: [
      { title: "[Project name]", description: "[One sentence describing what it does.]", url: "", tags: "Placeholder tag" },
      { title: "[Project name]", description: "[One sentence describing what it does.]", url: "", tags: "Placeholder tag" }
    ],
    audioSrc: "assets/Cloudrift%20-%20Anyone%20can%20find%20love%20(except%20you)%20(SPOTISAVER).mp3",
    musicArt: "assets/music-cover.png",
    musicLink: "",
    musicEmbed: "",
    playlist: "",
    songLink: "",
    songTitle: "Anyone can find love (except you)",
    songArtist: "",
    lyrics: ""
  };
  var STORAGE_KEY = "personal-profile-settings";
  // -------------------------------------------------------------------

  var root = document.documentElement;

  function loadSettings() {
    var saved = {};
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) saved = JSON.parse(raw) || {};
    } catch (error) {
      /* Storage may be unavailable; fall back to defaults. */
    }
    var settings = {};
    Object.keys(DEFAULTS).forEach(function (key) {
      if (key === "connections") {
        if (Array.isArray(saved.connections)) {
          settings.connections = saved.connections.map(function (item) {
            var entry = item || {};
            return {
              name: typeof entry.name === "string" ? entry.name : "",
              handle: typeof entry.handle === "string" ? entry.handle : "",
              url: typeof entry.url === "string" ? entry.url : ""
            };
          });
        } else {
          settings.connections = DEFAULTS.connections.map(function (item) {
            return Object.assign({}, item);
          });
        }
      } else if (key === "projects") {
        if (Array.isArray(saved.projects)) {
          settings.projects = saved.projects.map(function (item) {
            var entry = item || {};
            return {
              title: typeof entry.title === "string" ? entry.title : "",
              description: typeof entry.description === "string" ? entry.description : "",
              url: typeof entry.url === "string" ? entry.url : "",
              tags: typeof entry.tags === "string" ? entry.tags : ""
            };
          });
        } else {
          settings.projects = DEFAULTS.projects.map(function (item) {
            return Object.assign({}, item);
          });
        }
      } else {
        settings[key] = typeof saved[key] === "string" ? saved[key] : DEFAULTS[key];
      }
    });
    // Migrate the placeholder audio to the real track the owner added.
    if (!settings.audioSrc || settings.audioSrc === "assets/music-placeholder.wav") {
      settings.audioSrc = DEFAULTS.audioSrc;
    }
    return settings;
  }

  function saveSettings(settings) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch (error) {
      /* Private browsing can block storage; settings still apply for this visit. */
    }
  }

  var state = loadSettings();

  function setText(selector, value) {
    var element = document.querySelector(selector);
    if (element) element.textContent = value;
  }

  /* Footer year ------------------------------------------------------- */
  setText("[data-year]", String(new Date().getFullYear()));

  /* Copy page link ---------------------------------------------------- */
  var copyButton = document.querySelector("[data-copy-link]");
  if (copyButton && navigator.clipboard && navigator.clipboard.writeText) {
    var resetTimer;
    copyButton.addEventListener("click", function () {
      navigator.clipboard.writeText(window.location.href).then(
        function () {
          copyButton.textContent = "Link copied";
          copyButton.setAttribute("data-copied", "true");
          window.clearTimeout(resetTimer);
          resetTimer = window.setTimeout(function () {
            copyButton.textContent = "Copy page link";
            copyButton.removeAttribute("data-copied");
          }, 2000);
        },
        function () {
          copyButton.textContent = "Copy failed — select the address bar";
        }
      );
    });
  }

  /* Apply editable profile fields ------------------------------------- */
  function applyProfile(settings) {
    var name = settings.name.trim() || DEFAULTS.name;
    setText("[data-profile-name]", name);
    setText("[data-profile-handle]", settings.handle);
    setText("[data-profile-bio]", settings.bio);
    setText("[data-profile-location]", settings.location || "");
    setText("[data-profile-status]", settings.status);
    setText("[data-profile-initials]", settings.initials.trim() || DEFAULTS.initials);
    setText("[data-profile-footer-name]", name);

    document.title = name + " — personal profile";
    var description = document.querySelector('meta[name="description"]');
    if (description) {
      description.setAttribute("content", settings.bio.indexOf("[") === -1 && settings.bio.trim()
        ? settings.bio
        : "Personal profile of " + name + ".");
    }

    var avatar = document.querySelector(".avatar");
    if (avatar) {
      avatar.src = settings.avatarSrc || DEFAULTS.avatarSrc;
      avatar.alt = name.indexOf("[") === -1 ? name + "'s portrait" : "Placeholder portrait for " + name;
    }
  }

  /* Connections widget and editor ------------------------------------- */
  var connectionsGrid = document.querySelector("[data-connections-grid]");
  var connectionsEditor = document.querySelector("[data-connections-editor]");
  var draftConnections = [];

  function safeConnectionUrl(url) {
    var value = (url || "").trim();
    if (!value) return "";
    if (/^www\./i.test(value)) value = "https://" + value;
    if (/^(https?:\/\/|mailto:)/i.test(value)) return value;
    return "";
  }

  // Local SVG icon map: recognisable marks, no favicon requests, works offline.
  var SERVICE_PATTERNS = [
    {
      pattern: /(^|\.)github\.com$/i, name: "GitHub", color: "#24292f",
      icon: '<path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.56-1.11-4.56-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.56 9.56 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2z"/>'
    },
    {
      pattern: /(^|\.)gitlab\.com$/i, name: "GitLab", color: "#c1362a",
      icon: '<path d="M3 9 7 3l3 6H3zm18 0-4-6-3 6h7zM9 9h6l3 6-6 6-6-6z"/>'
    },
    {
      pattern: /(^|\.)codeberg\.org$/i, name: "Codeberg", color: "#2b6cb0",
      icon: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M5 14c4 3 10 3 14 0M9 8v8M15 8v8" fill="none" stroke="currentColor" stroke-width="1.5"/>'
    },
    {
      pattern: /(^|\.)(youtube\.com|youtu\.be)$/i, name: "YouTube", color: "#c90000",
      icon: '<path d="M3 8.5c0-1 .8-1.8 1.8-2C6.5 6 12 6 12 6s5.5 0 7.2.5c1 .2 1.8 1 1.8 2v7c0 1-.8 1.8-1.8 2C17.5 18 12 18 12 18s-5.5 0-7.2-.5c-1-.2-1.8-1-1.8-2z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m10.5 9.5 4 2.5-4 2.5z"/>'
    },
    {
      pattern: /(^|\.)spotify\.com$/i, name: "Spotify", color: "#148a3c",
      icon: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M7 9c3.5-1 7.5-.5 10 1M7.5 12.5c3-.9 6-.5 8 .8M8 16c2.5-.7 5-.4 6.5.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>'
    },
    {
      pattern: /(^|\.)instagram\.com$/i, name: "Instagram", color: "#a52a6a",
      icon: '<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17" cy="7" r="1.2"/>'
    },
    {
      pattern: /(^|\.)(discord\.com|discord\.gg)$/i, name: "Discord", color: "#5865f2",
      icon: '<path d="M8 8.5c2-1 6-1 8 0l1-1.5c2 2 2.5 5 2.5 5-2 1-4 1.5-4 1.5l-.5-1.5c-1.5.7-3.5.7-5 0L10 13.5s-2-.5-4-1.5c0 0 .5-3 2.5-5z" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="10" cy="11.3" r="1"/><circle cx="14" cy="11.3" r="1"/>'
    },
    {
      pattern: /(^|\.)(x\.com|twitter\.com)$/i, name: "X", color: "#111111",
      icon: '<path d="M4 4l16 16M20 4 4 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
    },
    {
      pattern: /(^|\.)(bsky\.app|bluesky\.app)$/i, name: "Bluesky", color: "#0a66c2",
      icon: '<path d="M12 11c-2-3.5-5-4.5-7-3.5 1.8.8 3 2.5 3 4-1 0-2 .2-2.8.9C3 14 5 16.5 7.5 16c3-.7 4.5-2.5 4.5-4.5 0 2 1.5 3.8 4.5 4.5 2.5.5 4.5-2 2.3-3.6-.8-.7-1.8-.9-2.8-.9 0-1.5 1.2-3.2 3-4-2-1-5 0-7 3.5z"/>'
    },
    {
      pattern: /(^|\.)linkedin\.com$/i, name: "LinkedIn", color: "#0a66c2",
      icon: '<rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><text x="6.5" y="16" font-size="9" font-weight="700" fill="currentColor">in</text>'
    },
    {
      pattern: /(^|\.)reddit\.com$/i, name: "Reddit", color: "#b93700",
      icon: '<circle cx="12" cy="13" r="7" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="9.5" cy="12.5" r="1"/><circle cx="14.5" cy="12.5" r="1"/><path d="M9.5 16c1.6 1.3 3.6 1.3 5 0M12 6v3M17 4l-2 2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>'
    },
    {
      pattern: /(^|\.)twitch\.tv$/i, name: "Twitch", color: "#6c2bd9",
      icon: '<path d="M5 3h16v11l-5 5h-4l-3 3v-3H5z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 7v5M15 7v5" fill="none" stroke="currentColor" stroke-width="1.6"/>'
    },
    {
      pattern: /(^|\.)(steampowered\.com|steamcommunity\.com)$/i, name: "Steam", color: "#1b2838",
      icon: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="14.5" cy="9.5" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="7" cy="16" r="2"/><path d="M9 14.5 12.5 11" fill="none" stroke="currentColor" stroke-width="1.6"/>'
    },
    {
      pattern: /^are\.na$/i, name: "Are.na", color: "#222222",
      icon: '<rect x="3" y="3" width="8" height="8" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="13" y="3" width="8" height="8"/><rect x="3" y="13" width="18" height="8" fill="none" stroke="currentColor" stroke-width="1.6"/>'
    },
    {
      pattern: /(^|\.)(facebook\.com|fb\.com)$/i, name: "Facebook", color: "#1877f2",
      icon: '<path d="M15 3h-2.5A3.5 3.5 0 0 0 9 6.5V9H7v3h2v9h3v-9h2.5l.5-3H12V6.8c0-.6.4-.8 1-.8h2z"/>'
    },
    {
      pattern: /(^|\.)tiktok\.com$/i, name: "TikTok", color: "#111111",
      icon: '<path d="M14 3v11.5a3.5 3.5 0 1 1-3-3.46" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M14 3c.6 2.6 2.3 4 5 4.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'
    }
  ];

  var EMAIL_ICON = {
    name: "Email", color: "#b23121",
    icon: '<rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="m3 7 9 6 9-6" fill="none" stroke="currentColor" stroke-width="1.7"/>'
  };
  var BLOG_ICON = {
    name: "Blog", color: "#5a67d8",
    icon: '<path d="M6 3h9l4 4v14H6z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M9 11h7M9 15h7" fill="none" stroke="currentColor" stroke-width="1.6"/>'
  };

  function detectService(connection) {
    var url = (connection.url || "").trim();
    var name = (connection.name || "").trim().toLowerCase();
    if (/^mailto:/i.test(url)) return EMAIL_ICON;

    var host = "";
    try {
      host = new URL(url).hostname.replace(/^www\./i, "");
    } catch (error) {
      host = "";
    }
    if (host) {
      for (var i = 0; i < SERVICE_PATTERNS.length; i += 1) {
        if (SERVICE_PATTERNS[i].pattern.test(host)) return SERVICE_PATTERNS[i];
      }
    }

    var keywords = [
      { word: "github", service: SERVICE_PATTERNS[0] },
      { word: "gitlab", service: SERVICE_PATTERNS[1] },
      { word: "codeberg", service: SERVICE_PATTERNS[2] },
      { word: "youtube", service: SERVICE_PATTERNS[3] },
      { word: "spotify", service: SERVICE_PATTERNS[4] },
      { word: "instagram", service: SERVICE_PATTERNS[5] },
      { word: "discord", service: SERVICE_PATTERNS[6] },
      { word: "bluesky", service: SERVICE_PATTERNS[8] },
      { word: "linkedin", service: SERVICE_PATTERNS[9] },
      { word: "reddit", service: SERVICE_PATTERNS[10] },
      { word: "twitch", service: SERVICE_PATTERNS[11] },
      { word: "steam", service: SERVICE_PATTERNS[12] },
      { word: "facebook", service: SERVICE_PATTERNS[14] },
      { word: "tiktok", service: SERVICE_PATTERNS[15] },
      { word: "email", service: EMAIL_ICON },
      { word: "blog", service: BLOG_ICON }
    ];
    for (var j = 0; j < keywords.length; j += 1) {
      if (name.indexOf(keywords[j].word) !== -1) return keywords[j].service;
    }
    if (host) {
      return {
        name: host,
        favicon: "https://www.google.com/s2/favicons?domain=" + encodeURIComponent(host) + "&sz=64"
      };
    }
    return null;
  }

  function setServiceIcon(element, service) {
    element.textContent = "";
    if (!service) return false;
    if (service.icon) {
      element.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
        service.icon + '</svg>';
      element.style.backgroundColor = service.color;
      element.style.color = "#fff";
      element.title = service.name;
      return true;
    }
    if (service.favicon) {
      var image = document.createElement("img");
      image.src = service.favicon;
      image.alt = "";
      image.setAttribute("aria-hidden", "true");
      image.onerror = function () {
        element.textContent = (service.name || "?").charAt(0).toUpperCase();
      };
      element.appendChild(image);
      element.style.backgroundColor = "rgba(255,255,255,.12)";
      element.style.color = "#fff";
      element.title = service.name;
      return true;
    }
    return false;
  }

  function renderConnections(connections) {
    if (!connectionsGrid) return;
    connectionsGrid.textContent = "";
    if (!connections.length) {
      var empty = document.createElement("p");
      empty.className = "section-intro";
      empty.textContent = "No links yet. Add one in Settings.";
      connectionsGrid.appendChild(empty);
      return;
    }

    connections.forEach(function (connection) {
      var name = (connection.name || "").trim() || "Connection";
      var handle = (connection.handle || "").trim();
      var url = safeConnectionUrl(connection.url);
      var card = document.createElement(url ? "a" : "div");
      card.className = "surface-card connection-card" + (url ? "" : " is-placeholder");
      if (url) {
        card.href = url;
        card.target = "_blank";
        card.rel = "noopener noreferrer";
        card.setAttribute("aria-label", name + (handle ? " — " + handle : ""));
      }

      var service = detectService(connection);
      var icon = document.createElement("span");
      icon.className = "connection-icon";
      icon.setAttribute("aria-hidden", "true");
      if (!setServiceIcon(icon, service)) icon.textContent = name.charAt(0).toUpperCase();

      var text = document.createElement("span");
      text.className = "connection-text";
      var nameEl = document.createElement("p");
      nameEl.className = "connection-name";
      nameEl.textContent = name;
      var handleEl = document.createElement("p");
      handleEl.className = "connection-handle";
      handleEl.textContent = url ? (handle || "Open link") : "Add a URL in Settings";
      text.appendChild(nameEl);
      text.appendChild(handleEl);

      var arrow = document.createElement("span");
      arrow.className = "connection-arrow";
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "↗";

      card.appendChild(icon);
      card.appendChild(text);
      card.appendChild(arrow);
      connectionsGrid.appendChild(card);
    });
  }

  function updateConnectionPreview(element, index) {
    var connection = draftConnections[index] || {};
    var service = detectService(connection);
    var name = (connection.name || "").trim() || "?";
    if (!setServiceIcon(element, service)) {
      element.style.backgroundColor = "";
      element.style.color = "";
      element.textContent = name.charAt(0).toUpperCase();
      element.title = "Custom link";
    }
  }

  function makeConnectionInput(label, value, key, index) {
    var input = document.createElement("input");
    input.type = "text";
    input.placeholder = label;
    input.setAttribute("aria-label", label);
    input.value = value || "";
    input.addEventListener("input", function () {
      draftConnections[index][key] = input.value;
    });
    return input;
  }

  function renderConnectionEditor() {
    if (!connectionsEditor) return;
    connectionsEditor.textContent = "";

    draftConnections.forEach(function (connection, index) {
      var row = document.createElement("div");
      row.className = "connection-row";
      row.appendChild(makeConnectionInput("Service name", connection.name, "name", index));
      row.appendChild(makeConnectionInput("Handle or label", connection.handle, "handle", index));
      row.appendChild(makeConnectionInput("URL (https:// or mailto:)", connection.url, "url", index));

      var preview = document.createElement("span");
      preview.className = "connection-preview";
      row.addEventListener("input", function () {
        updateConnectionPreview(preview, index);
      });

      var actions = document.createElement("div");
      actions.className = "row-actions";

      var up = document.createElement("button");
      up.type = "button";
      up.className = "mini-button";
      up.textContent = "↑ Up";
      up.disabled = index === 0;
      up.addEventListener("click", function () {
        var previous = draftConnections[index - 1];
        draftConnections[index - 1] = connection;
        draftConnections[index] = previous;
        renderConnectionEditor();
      });

      var down = document.createElement("button");
      down.type = "button";
      down.className = "mini-button";
      down.textContent = "↓ Down";
      down.disabled = index === draftConnections.length - 1;
      down.addEventListener("click", function () {
        var next = draftConnections[index + 1];
        draftConnections[index + 1] = connection;
        draftConnections[index] = next;
        renderConnectionEditor();
      });

      var remove = document.createElement("button");
      remove.type = "button";
      remove.className = "mini-button";
      remove.textContent = "Remove";
      remove.addEventListener("click", function () {
        draftConnections.splice(index, 1);
        renderConnectionEditor();
      });

      actions.appendChild(up);
      actions.appendChild(down);
      actions.appendChild(remove);
      row.appendChild(actions);
      row.appendChild(preview);
      connectionsEditor.appendChild(row);
      updateConnectionPreview(preview, index);
    });
  }

  /* Projects editor and cards ----------------------------------------- */
  var projectsGrid = document.querySelector("[data-projects-grid]");
  var projectsEditor = document.querySelector("[data-projects-editor]");
  var draftProjects = [];

  function renderProjects(projects) {
    if (!projectsGrid) return;
    projectsGrid.textContent = "";
    if (!projects.length) {
      var empty = document.createElement("p");
      empty.className = "section-intro";
      empty.textContent = "No projects yet. Add one in Settings.";
      projectsGrid.appendChild(empty);
      return;
    }

    projects.forEach(function (project, index) {
      var title = (project.title || "").trim() || "Project";
      var description = (project.description || "").trim();
      var url = safeConnectionUrl(project.url);
      var card = document.createElement("article");
      card.className = "project-card surface-card";

      var kicker = document.createElement("p");
      kicker.className = "card-kicker";
      kicker.textContent = "Project " + String(index + 1).padStart(2, "0");

      var heading = document.createElement("h3");
      heading.textContent = title;

      var body = document.createElement("p");
      body.textContent = description || "Add a description in Settings.";

      var tags = document.createElement("ul");
      tags.className = "tag-list";
      tags.setAttribute("aria-label", "Topics");
      String(project.tags || "").split(",").map(function (tag) {
        return tag.trim();
      }).filter(Boolean).forEach(function (tag) {
        var li = document.createElement("li");
        li.textContent = tag;
        tags.appendChild(li);
      });

      var link = document.createElement(url ? "a" : "span");
      link.className = "card-link";
      if (url) {
        link.href = url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.setAttribute("aria-label", title + " — open project");
      }
      link.textContent = url ? "View project ↗" : "Add a URL in Settings";

      card.appendChild(kicker);
      card.appendChild(heading);
      card.appendChild(body);
      if (tags.children.length) card.appendChild(tags);
      card.appendChild(link);
      projectsGrid.appendChild(card);
    });
  }

  function makeProjectInput(label, value, key, index) {
    var input = document.createElement("input");
    input.type = "text";
    input.placeholder = label;
    input.setAttribute("aria-label", label);
    input.value = value || "";
    input.addEventListener("input", function () {
      draftProjects[index][key] = input.value;
    });
    return input;
  }

  function renderProjectEditor() {
    if (!projectsEditor) return;
    projectsEditor.textContent = "";
    draftProjects.forEach(function (project, index) {
      var row = document.createElement("div");
      row.className = "connection-row";
      row.appendChild(makeProjectInput("Project name", project.title, "title", index));
      row.appendChild(makeProjectInput("Description", project.description, "description", index));
      row.appendChild(makeProjectInput("URL (https://)", project.url, "url", index));
      row.appendChild(makeProjectInput("Tags (comma separated)", project.tags, "tags", index));

      var actions = document.createElement("div");
      actions.className = "row-actions";
      [
        { text: "↑ Up", disabled: index === 0, run: function () {
          var previous = draftProjects[index - 1];
          draftProjects[index - 1] = project;
          draftProjects[index] = previous;
          renderProjectEditor();
        } },
        { text: "↓ Down", disabled: index === draftProjects.length - 1, run: function () {
          var next = draftProjects[index + 1];
          draftProjects[index + 1] = project;
          draftProjects[index] = next;
          renderProjectEditor();
        } },
        { text: "Remove", disabled: false, run: function () {
          draftProjects.splice(index, 1);
          renderProjectEditor();
        } }
      ].forEach(function (action) {
        var button = document.createElement("button");
        button.type = "button";
        button.className = "mini-button";
        button.textContent = action.text;
        button.disabled = action.disabled;
        button.addEventListener("click", action.run);
        actions.appendChild(button);
      });
      row.appendChild(actions);
      projectsEditor.appendChild(row);
    });
  }

  /* Wallpaper-driven palette ------------------------------------------ */
  function setVar(name, value) {
    root.style.setProperty(name, value);
  }

  function rgbToHsl(r, g, b) {
    r /= 255;
    g /= 255;
    b /= 255;
    var max = Math.max(r, g, b);
    var min = Math.min(r, g, b);
    var delta = max - min;
    var h = 0;
    var s = 0;
    var l = (max + min) / 2;

    if (delta !== 0) {
      s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
      if (max === r) h = (g - b) / delta + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / delta + 2;
      else h = (r - g) / delta + 4;
      h /= 6;
    }
    return { h: h * 360, s: s, l: l };
  }

  function hueDistance(a, b) {
    var d = Math.abs(a - b) % 360;
    return d > 180 ? 360 - d : d;
  }

  function applyPalette(image) {
    var canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 40;
    var ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    var pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;

    var avgR = 0;
    var avgG = 0;
    var avgB = 0;
    var buckets = [];
    var i;
    for (i = 0; i < 12; i += 1) buckets.push({ sin: 0, cos: 0, weight: 0 });

    for (i = 0; i < pixels.length; i += 4) {
      var r = pixels[i];
      var g = pixels[i + 1];
      var b = pixels[i + 2];
      avgR += r;
      avgG += g;
      avgB += b;

      var hsl = rgbToHsl(r, g, b);
      if (hsl.s > 0.28 && hsl.l > 0.16 && hsl.l < 0.92) {
        var weight = hsl.s * (1 - Math.abs(hsl.l - 0.55));
        if (weight <= 0) continue;
        var bucket = buckets[Math.floor(hsl.h / 30) % 12];
        var radians = hsl.h * Math.PI / 180;
        bucket.sin += Math.sin(radians) * weight;
        bucket.cos += Math.cos(radians) * weight;
        bucket.weight += weight;
      }
    }

    var count = pixels.length / 4;
    var base = rgbToHsl(avgR / count, avgG / count, avgB / count);
    var baseHue = Math.round(base.h);

    var ranked = buckets
      .map(function (bucket) {
        var degrees = Math.atan2(bucket.sin, bucket.cos) * 180 / Math.PI;
        return { hue: (degrees + 360) % 360, weight: bucket.weight };
      })
      .filter(function (bucket) { return bucket.weight > 0; })
      .sort(function (a, b) { return b.weight - a.weight; });

    var hueA = ranked.length ? Math.round(ranked[0].hue) : 28;
    var hueB;
    if (ranked.length > 1) {
      hueB = Math.round(ranked[1].hue);
      if (hueDistance(hueA, hueB) < 45) hueB = (hueA + 150) % 360;
    } else {
      hueB = (hueA + 150) % 360;
    }

    // Darker overlays and card fills for brighter wallpapers keep text readable.
    var avgLuma = (0.2126 * avgR + 0.7152 * avgG + 0.0722 * avgB) / (count * 255);
    var veilBottom = Math.max(.2, Math.min(.78, .2 + avgLuma * .85));
    var veilTop = veilBottom * .45;
    var cardFill = Math.max(.4, Math.min(.92, .42 + avgLuma * .7));
    var headerFill = Math.max(.6, Math.min(.9, .62 + avgLuma * .3));

    setVar("--bg", "hsl(" + baseHue + " 32% 9%)");
    setVar("--bg-deep", "hsl(" + baseHue + " 36% 5%)");
    setVar("--veil-top", "hsla(" + baseHue + ", 34%, 6%, " + veilTop.toFixed(2) + ")");
    setVar("--veil-bottom", "hsla(" + baseHue + ", 38%, 4%, " + veilBottom.toFixed(2) + ")");
    setVar("--header-bg", "hsla(" + baseHue + ", 32%, 7%, " + headerFill.toFixed(2) + ")");
    setVar("--card-fill", "hsla(" + baseHue + ", 30%, 6%, " + cardFill.toFixed(2) + ")");
    setVar("--shadow-tight", "hsla(" + baseHue + ", 40%, 4%, .3)");
    setVar("--shadow-soft", "hsla(" + baseHue + ", 45%, 3%, .42)");
    setVar("--surface", "hsla(" + baseHue + ", 24%, 88%, .065)");
    setVar("--surface-strong", "hsla(" + baseHue + ", 24%, 88%, .105)");
    setVar("--line", "hsla(" + baseHue + ", 22%, 84%, .18)");
    setVar("--text", "hsl(" + baseHue + " 16% 96%)");
    setVar("--muted", "hsl(" + baseHue + " 18% 75%)");
    setVar("--accent", "hsl(" + hueA + " 82% 68%)");
    setVar("--accent-2", "hsl(" + hueB + " 72% 66%)");
    setVar("--accent-soft", "hsla(" + hueA + ", 82%, 68%, .14)");
    setVar("--accent-2-soft", "hsla(" + hueB + ", 72%, 66%, .14)");
    setVar("--accent-contrast", "hsl(" + hueA + " 58% 10%)");
  }

  function loadWallpaper(src) {
    var image = new Image();
    image.onload = function () {
      // getImageData can throw for cross-origin or file:// images.
      // The fallback palette in styles.css stays in place if it does.
      try {
        applyPalette(image);
      } catch (error) {
        /* Keep the fallback palette. */
      }
      setVar("--wallpaper-image", "url('" + src.replace(/['"\r\n]/g, "") + "')");
    };
    image.src = src;
  }

  /* Discord activity (Lanyard public API) ----------------------------- */
  var presenceToken = 0;
  var activityCard = document.querySelector("[data-activity]");

  function activityPart(name) {
    return activityCard ? activityCard.querySelector("[data-activity-" + name + "]") : null;
  }

  var STATUS_LABELS = {
    online: "Online",
    idle: "Idle",
    dnd: "Do not disturb",
    offline: "Offline"
  };

  function statusLabel(value) {
    return STATUS_LABELS[value] || "Offline";
  }

  // The activity line is only rendered when there is something to show.
  function showActivity(text) {
    var detailEl = activityPart("detail");
    if (!detailEl) return;
    detailEl.textContent = text || "";
    detailEl.hidden = !text;
    if (activityCard) activityCard.classList.toggle("has-activity", !!text);
  }

  function resetActivity() {
    if (!activityCard) return;
    var nameEl = activityPart("name");
    var statusEl = activityPart("status");
    var dotEl = activityPart("dot");
    var avatarEl = activityPart("avatar");
    var footnoteEl = activityPart("footnote");
    // Profile and status come from Lanyard; these are the placeholders before it loads.
    if (nameEl) nameEl.textContent = "[Your Discord name]";
    if (statusEl) statusEl.textContent = "Offline";
    if (dotEl) dotEl.setAttribute("data-status", "offline");
    if (avatarEl) {
      avatarEl.src = state.avatarSrc || DEFAULTS.avatarSrc;
      avatarEl.alt = "Placeholder Discord avatar";
    }
    showActivity("");
    if (footnoteEl) footnoteEl.textContent = "Presence is read from Lanyard's public API on page load.";
  }

  function loadDiscord(id) {
    presenceToken += 1;
    var token = presenceToken;
    resetActivity(id);
    if (!activityCard || !/^\d{15,20}$/.test(id)) return;

    fetch("https://api.lanyard.rest/v1/users/" + id)
      .then(function (response) {
        if (response.ok) return response.json();
        return response.json().then(
          function (body) {
            var code = body && body.error && body.error.code;
            throw new Error(code === "user_not_monitored" ? "not_monitored" : "HTTP " + response.status);
          },
          function () { throw new Error("HTTP " + response.status); }
        );
      })
      .then(function (payload) {
        if (token !== presenceToken) return;
        var data = payload && payload.data;
        if (!data) {
          if (payload && payload.error && payload.error.code === "user_not_monitored") {
            throw new Error("not_monitored");
          }
          throw new Error("No presence data");
        }

        var user = data.discord_user || {};
        var displayName = user.display_name || user.global_name || user.username || "[Your Discord name]";
        var status = data.discord_status || "offline";

        var nameEl = activityPart("name");
        var statusEl = activityPart("status");
        var dotEl = activityPart("dot");
        var avatarEl = activityPart("avatar");
        var footnoteEl = activityPart("footnote");

        if (nameEl) nameEl.textContent = displayName;
        if (statusEl) statusEl.textContent = statusLabel(status);
        if (dotEl) dotEl.setAttribute("data-status", status);

        var activities = Array.isArray(data.activities)
          ? data.activities.filter(function (item) { return item && item.type !== 4; })
          : [];
        if (activityCard) activityCard.classList.toggle("has-activity", activities.length > 0);
        if (activities.length) {
          var current = activities[0];
          var label = current.type === 2 ? "Listening to" : current.type === 3 ? "Watching" : "Playing";
          showActivity(label + " " + (current.name || "") +
            (current.details ? " — " + current.details : ""));
        } else {
          showActivity("");
        }

        if (avatarEl && user.id && user.avatar) {
          avatarEl.src = "https://cdn.discordapp.com/avatars/" +
            encodeURIComponent(user.id) + "/" + encodeURIComponent(user.avatar) + ".webp?size=128";
          avatarEl.alt = displayName + "'s Discord avatar";
        }
        if (footnoteEl) footnoteEl.textContent = "Presence from Lanyard's public API · read on page load.";
      })
      .catch(function (error) {
        if (token !== presenceToken) return;
        var notMonitored = error && error.message === "not_monitored";
        var footnoteEl = activityPart("footnote");
        // Keep the manually configured profile and status already on the card.
        showActivity("");
        if (footnoteEl) {
          footnoteEl.textContent = notMonitored
            ? "This ID is not tracked by Lanyard — showing your settings above."
            : "Live presence unavailable — showing your settings above.";
        }
      });
  }

  /* Settings dialog --------------------------------------------------- */
  var dialog = document.querySelector("[data-settings-dialog]");
  var form = document.querySelector("[data-settings-form]");
  var statusMessage = document.querySelector("[data-settings-status]");
  var openButton = document.querySelector("[data-settings-open]");

  function fillForm(settings) {
    if (!form) return;
    form.elements.name.value = settings.name;
    form.elements.handle.value = settings.handle;
    form.elements.bio.value = settings.bio;
    form.elements.status.value = settings.status;
    form.elements.initials.value = settings.initials;
    form.elements.avatarSrc.value = settings.avatarSrc;
    form.elements.wallpaper.value = settings.wallpaper;
    form.elements.settingsApi.value = settings.settingsApi;
    form.elements.discordId.value = settings.discordId;
    form.elements.audioSrc.value = settings.audioSrc;
    form.elements.musicLink.value = settings.musicLink;
    form.elements.musicEmbed.value = settings.musicEmbed;
    form.elements.playlist.value = settings.playlist;
    form.elements.songLink.value = settings.songLink;
    draftConnections = settings.connections.map(function (item) {
      return Object.assign({}, item);
    });
    draftProjects = settings.projects.map(function (item) {
      return Object.assign({}, item);
    });
    renderConnectionEditor();
    renderProjectEditor();
  }

  function openSettings() {
    if (!dialog || !form) return;
    fillForm(state);
    if (statusMessage) statusMessage.textContent = "";
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  }

  function closeSettings() {
    if (!dialog) return;
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
  }

  /* Password gate for the editor -------------------------------------- */
  // Set this string in the source to fix a password. Leave blank to let the
  // owner create one on first use (stored as a hash in this browser).
  var PROFILE_PASSWORD = "";
  var PASSWORD_KEY = "personal-profile-edit-password";
  var passwordDialog = document.querySelector("[data-password-dialog]");
  var passwordForm = document.querySelector("[data-password-form]");
  var passwordStatus = document.querySelector("[data-password-status]");
  var passwordNote = document.querySelector("[data-password-note]");
  var passwordLabel = document.querySelector("[data-password-label]");
  var passwordConfirmField = document.querySelector("[data-password-confirm-field]");
  var passwordSubmit = document.querySelector("[data-password-submit]");
  var unlocked = false;

  function hashPassword(value) {
    var hash = 5381;
    for (var i = 0; i < value.length; i += 1) {
      hash = ((hash << 5) + hash) + value.charCodeAt(i);
    }
    return String(hash >>> 0);
  }

  function storedPasswordHash() {
    try {
      return window.localStorage.getItem(PASSWORD_KEY);
    } catch (error) {
      return null;
    }
  }

  function passwordMatches(value) {
    if (PROFILE_PASSWORD) return value === PROFILE_PASSWORD;
    var saved = storedPasswordHash();
    return saved !== null && saved === hashPassword(value);
  }

  function openPasswordGate() {
    if (unlocked) {
      openSettings();
      return;
    }
    if (!passwordDialog || !passwordForm) {
      openSettings();
      return;
    }
    var setup = !PROFILE_PASSWORD && storedPasswordHash() === null;
    passwordForm.elements.password.value = "";
    passwordForm.elements.confirmPassword.value = "";
    passwordConfirmField.hidden = !setup;
    passwordLabel.textContent = setup ? "New password" : "Password";
    passwordSubmit.textContent = setup ? "Set password" : "Unlock";
    passwordNote.textContent = setup
      ? "Choose a password. It is saved in this browser only."
      : "Enter your password to edit this page.";
    if (passwordStatus) passwordStatus.textContent = "";
    if (typeof passwordDialog.showModal === "function") passwordDialog.showModal();
    else passwordDialog.setAttribute("open", "");
  }

  function closePasswordGate() {
    if (!passwordDialog) return;
    if (typeof passwordDialog.close === "function") passwordDialog.close();
    else passwordDialog.removeAttribute("open");
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-password-close]"), function (button) {
    button.addEventListener("click", closePasswordGate);
  });
  if (passwordDialog) {
    passwordDialog.addEventListener("click", function (event) {
      if (event.target === passwordDialog) closePasswordGate();
    });
  }

  if (passwordForm) {
    passwordForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var value = passwordForm.elements.password.value;
      var setup = !passwordConfirmField.hidden;
      if (setup) {
        var confirm = passwordForm.elements.confirmPassword.value;
        if (!value) {
          passwordStatus.textContent = "Choose a password.";
          return;
        }
        if (value !== confirm) {
          passwordStatus.textContent = "Passwords do not match.";
          return;
        }
        try { localStorage.setItem(PASSWORD_KEY, hashPassword(value)); } catch (error) { /* ignore */ }
      } else if (!passwordMatches(value)) {
        passwordStatus.textContent = "Incorrect password.";
        return;
      }
      unlocked = true;
      document.body.classList.add("is-unlocked");
      closePasswordGate();
      openSettings();
    });
  }

  var changePasswordButton = document.querySelector("[data-change-password]");
  if (changePasswordButton) {
    changePasswordButton.addEventListener("click", function () {
      var status = document.querySelector("[data-password-change-status]");
      var current = form.elements.currentPassword.value;
      var next = form.elements.nextPassword.value;
      if (!passwordMatches(current)) {
        status.textContent = "Current password is incorrect.";
        return;
      }
      if (!next) {
        status.textContent = "Enter a new password.";
        return;
      }
      try { localStorage.setItem(PASSWORD_KEY, hashPassword(next)); } catch (error) { /* ignore */ }
      form.elements.currentPassword.value = "";
      form.elements.nextPassword.value = "";
      status.textContent = "Password updated.";
    });
  }

  /* Music player: lyrics, embed, playlist and custom controls ----------- */
  var audioEl = document.querySelector("[data-audio]");
  var frameHost = document.querySelector("[data-music-preview]");
  var playerBar = document.querySelector("[data-player-bar]");
  var musicArt = document.querySelector("[data-music-art]");
  var linkEl = document.querySelector("[data-music-link]");
  var playBtn = document.querySelector("[data-music-play]");
  var shuffleBtn = document.querySelector("[data-shuffle]");
  var seekEl = document.querySelector("[data-progress]");
  var volumeEl = document.querySelector("[data-volume]");
  var muteBtn = document.querySelector("[data-mute]");
  var currentEl = document.querySelector("[data-current]");
  var durationEl = document.querySelector("[data-duration]");
  var stateEl = document.querySelector("[data-player-state]");

  function formatTime(seconds) {
    if (!isFinite(seconds) || seconds < 0) return "0:00";
    var total = Math.floor(seconds);
    return Math.floor(total / 60) + ":" + String(total % 60).padStart(2, "0");
  }

  var playlistTracks = [];
  var currentTrackIndex = -1;

  function playRandomTrack() {
    if (!playlistTracks.length || !audioEl) return;
    var index = playlistTracks.length === 1 ? 0 : Math.floor(Math.random() * playlistTracks.length);
    if (index === currentTrackIndex && playlistTracks.length > 1) index = (index + 1) % playlistTracks.length;
    currentTrackIndex = index;
    audioEl.src = playlistTracks[index];
    if (stateEl) stateEl.textContent = "Track " + (index + 1) + " / " + playlistTracks.length;
    var played = audioEl.play();
    if (played && played.catch) played.catch(function () { /* Autoplay may be blocked. */ });
  }

  function directAudioUrl(value) {
    var text = (value || "").trim();
    return /^https?:\/\/.+\.(mp3|wav|ogg|m4a|aac|flac)(\?.*)?$/i.test(text) ? text : "";
  }

  function embedFromLink(value) {
    var text = (value || "").trim();
    try {
      var url = new URL(text);
      var host = url.hostname.replace(/^www\./i, "");
      var match;
      if (/spotify\.com$/i.test(host)) {
        match = url.pathname.match(/^\/(track|playlist|album)\/([A-Za-z0-9]+)/);
        if (match) return "https://open.spotify.com/embed/" + match[1] + "/" + match[2];
      }
      if (/youtube\.com$/i.test(host)) {
        var videoId = url.searchParams.get("v");
        if (videoId) return "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(videoId);
      }
      if (/youtu\.be$/i.test(host)) {
        var shortId = url.pathname.replace(/^\//, "");
        if (shortId) return "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(shortId);
      }
    } catch (error) { /* Not embeddable. */ }
    return "";
  }

  function applyMusic() {
    playlistTracks = String(state.playlist || "").split(/\r?\n/).map(function (line) {
      return line.trim();
    }).filter(Boolean);

    var directAudio = directAudioUrl(state.songLink) || directAudioUrl(state.musicLink);
    var embedUrl = directAudio || playlistTracks.length
      ? ""
      : (state.musicEmbed || embedFromLink(state.songLink) || embedFromLink(state.musicLink));

    if (musicArt) musicArt.src = state.musicArt || state.avatarSrc || DEFAULTS.avatarSrc;

    if (linkEl) {
      var target = (state.musicLink || "").trim();
      var linkWidget = document.querySelector('[data-widget="songlink"]');
      if (/^https?:\/\//i.test(target)) {
        linkEl.href = target;
        linkEl.hidden = false;
        if (linkWidget) linkWidget.hidden = false;
      } else {
        linkEl.hidden = true;
        linkEl.href = "#";
        if (linkWidget) linkWidget.hidden = true;
      }
    }
    if (shuffleBtn) shuffleBtn.hidden = playlistTracks.length === 0;

    if (frameHost) {
      var frame = frameHost.querySelector("iframe");
      if (embedUrl) {
        if (!frame) {
          frame = document.createElement("iframe");
          frame.title = "Music preview";
          frame.setAttribute("loading", "lazy");
          frame.setAttribute("allow", "encrypted-media; picture-in-picture");
          frame.setAttribute("allowfullscreen", "");
          frameHost.appendChild(frame);
        }
        frame.src = embedUrl;
        frameHost.hidden = false;
      } else {
        if (frame) frame.remove();
        frameHost.hidden = true;
      }
    }

    if (playerBar) playerBar.hidden = !!embedUrl;
    if (audioEl && !embedUrl) {
      audioEl.src = playlistTracks.length ? playlistTracks[0] : (directAudio || state.audioSrc || DEFAULTS.audioSrc);
    }
    if (stateEl) {
      if (state.songTitle) stateEl.textContent = state.songTitle;
      else if (playlistTracks.length) stateEl.textContent = "Playlist · " + playlistTracks.length + " tracks";
      else if (embedUrl) stateEl.textContent = "Embedded player";
      else stateEl.textContent = "No song selected";
    }

  }

  function cleanSongText(value) {
    return String(value || "")
      .replace(/\s*[\[(](official[^)\]]*|lyrics?|audio|video|mv|hd|hq)[)\]]\s*$/i, "")
      .trim();
  }

  function splitSongText(value, trackFirst) {
    var parts = String(value || "").split(/\s+[-–—]\s+/).map(function (part) {
      return cleanSongText(part);
    }).filter(Boolean);
    if (parts.length < 2) return { title: cleanSongText(value), artist: "" };
    return trackFirst
      ? { title: parts[0], artist: parts.slice(1).join(" - ") }
      : { artist: parts[0], title: parts.slice(1).join(" - ") };
  }

  function parseSongQuery(value) {
    var text = value.trim();
    if (!text) return Promise.resolve(null);
    try {
      var parsed = new URL(text);
      var host = parsed.hostname.replace(/^www\./i, "");
      if (/spotify\.com$/i.test(host)) {
        return fetch("https://open.spotify.com/oembed?url=" + encodeURIComponent(text))
          .then(function (response) {
            if (!response.ok) throw new Error("oEmbed failed");
            return response.json();
          })
          .then(function (data) {
            // Spotify titles are usually "Track - Artist".
            return splitSongText(data.title || "", true);
          });
      }
      if (/youtube\.com$/i.test(host) || /youtu\.be$/i.test(host)) {
        return fetch("https://www.youtube.com/oembed?url=" + encodeURIComponent(text) + "&format=json")
          .then(function (response) {
            if (!response.ok) throw new Error("oEmbed failed");
            return response.json();
          })
          .then(function (data) {
            var song = splitSongText(cleanSongText(data.title || ""), false);
            if (!song.artist && data.author_name) song.artist = cleanSongText(data.author_name);
            return song;
          });
      }
    } catch (error) {
      /* Treat the input as a plain "Artist - Title" string. */
    }
    return Promise.resolve(splitSongText(text, true));
  }

  var autoImportQuery = "";

  function importLyrics(silent) {
    var status = document.querySelector("[data-lyrics-status]");
    var query = (!silent && form && form.elements.songLink)
      ? form.elements.songLink.value.trim()
      : (state.songLink || "").trim();
    autoImportQuery = query;
    if (!query) {
      if (!silent && status) status.textContent = "Enter a song link or Artist - Title.";
      return;
    }
    if (!silent && status) status.textContent = "Looking up lyrics…";
    parseSongQuery(query)
      .then(function (song) {
        if (!song || !song.title) throw new Error("No title");
        var api = "https://lrclib.net/api/search?track_name=" + encodeURIComponent(song.title) +
          (song.artist ? "&artist_name=" + encodeURIComponent(song.artist) : "") + "&limit=5";
        return fetch(api)
          .then(function (response) {
            if (!response.ok) throw new Error("HTTP " + response.status);
            return response.json();
          })
          .then(function (results) {
            var candidates = Array.isArray(results)
              ? results.filter(function (item) { return item.syncedLyrics; })
              : [];
            var title = (song.title || "").toLowerCase();
            var artist = (song.artist || "").toLowerCase();
            var match = candidates.filter(function (item) {
              return (item.trackName || "").toLowerCase() === title &&
                (item.artistName || "").toLowerCase() === artist;
            })[0] || candidates.filter(function (item) {
              return (item.trackName || "").toLowerCase() === artist &&
                (item.artistName || "").toLowerCase() === title;
            })[0] || candidates.filter(function (item) {
              return (item.artistName || "").toLowerCase() === artist ||
                (item.artistName || "").toLowerCase() === title;
            })[0] || candidates.filter(function (item) {
              return (item.trackName || "").toLowerCase() === title ||
                (item.trackName || "").toLowerCase() === artist;
            })[0] || candidates[0];

            if (!match && artist) {
              var fallback = "https://lrclib.net/api/search?track_name=" + encodeURIComponent(song.title) + "&limit=5";
              return fetch(fallback).then(function (response) {
                if (!response.ok) throw new Error("HTTP " + response.status);
                return response.json();
              }).then(function (more) {
                var second = Array.isArray(more) ? more.filter(function (item) { return item.syncedLyrics; })[0] : null;
                if (!second) throw new Error("No synced lyrics");
                return second;
              });
            }
            if (!match) throw new Error("No synced lyrics");
            return match;
          })
          .then(function (match) {
            state.songTitle = match.trackName || song.title;
            state.songArtist = match.artistName || song.artist;
            state.lyrics = match.syncedLyrics;
            saveSettings(state);
            applyMusic();
            if (!silent && status) status.textContent = "Imported synced lyrics for " + state.songTitle + ".";
          });
      })
      .catch(function () {
        if (!silent && status) status.textContent = "Could not find synced lyrics. Try 'Artist - Title' instead.";
      });
  }

  function applySettings(settings) {
    state = settings;
    saveSettings(settings);
    applyProfile(settings);
    renderProjects(settings.projects);
    renderConnections(settings.connections);
    applyMusic();
    loadWallpaper(settings.wallpaper);
    loadDiscord(settings.discordId);
  }

  if (openButton) openButton.addEventListener("click", openPasswordGate);
  Array.prototype.forEach.call(document.querySelectorAll("[data-settings-close]"), function (button) {
    button.addEventListener("click", closeSettings);
  });
  if (dialog) {
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) closeSettings();
    });
  }

  /* Live-apply the fields people change most often --------------------- */
  if (form) {
    var wallpaperInput = form.elements.wallpaper;
    var wallpaperTimer;
    if (wallpaperInput) {
      wallpaperInput.addEventListener("input", function () {
        state.wallpaper = wallpaperInput.value.trim() || DEFAULTS.wallpaper;
        saveSettings(state);
        window.clearTimeout(wallpaperTimer);
        wallpaperTimer = window.setTimeout(function () {
          loadWallpaper(state.wallpaper);
        }, 180);
      });
    }

    var discordInput = form.elements.discordId;
    var discordTimer;
    if (discordInput) {
      discordInput.addEventListener("input", function () {
        var value = discordInput.value.trim();
        if (value && !/^\d{15,20}$/.test(value)) return;
        state.discordId = value;
        saveSettings(state);
        window.clearTimeout(discordTimer);
        discordTimer = window.setTimeout(function () {
          loadDiscord(state.discordId);
        }, 400);
      });
    }

    var avatarInput = form.elements.avatarSrc;
    if (avatarInput) {
      avatarInput.addEventListener("input", function () {
        state.avatarSrc = avatarInput.value.trim() || DEFAULTS.avatarSrc;
        saveSettings(state);
        applyProfile(state);
      });
    }
  }

  var addConnectionButton = document.querySelector("[data-connection-add]");
  if (addConnectionButton) {
    addConnectionButton.addEventListener("click", function () {
      draftConnections.push({ name: "", handle: "", url: "" });
      renderConnectionEditor();
      var inputs = connectionsEditor ? connectionsEditor.querySelectorAll(".connection-row input") : [];
      if (inputs.length) inputs[inputs.length - 3].focus();
    });
  }

  var addProjectButton = document.querySelector("[data-project-add]");
  if (addProjectButton) {
    addProjectButton.addEventListener("click", function () {
      draftProjects.push({ title: "", description: "", url: "", tags: "" });
      renderProjectEditor();
      var inputs = projectsEditor ? projectsEditor.querySelectorAll(".connection-row input") : [];
      if (inputs.length) inputs[inputs.length - 4].focus();
    });
  }

  var clearEmbedButton = document.querySelector("[data-clear-embed]");
  if (clearEmbedButton) {
    clearEmbedButton.addEventListener("click", function () {
      state.musicEmbed = "";
      saveSettings(state);
      applyMusic();
      var status = document.querySelector("[data-lyrics-status]");
      if (status) status.textContent = "Preview embed cleared.";
    });
  }

  var importLyricsButton = document.querySelector("[data-import-lyrics]");
  if (importLyricsButton) {
    importLyricsButton.addEventListener("click", function () { importLyrics(false); });
  }

  var lrcInput = document.getElementById("setting-lrc");
  if (lrcInput) {
    lrcInput.addEventListener("change", function () {
      var file = lrcInput.files && lrcInput.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        state.lyrics = String(reader.result || "");
        state.songTitle = file.name.replace(/\.lrc$/i, "");
        saveSettings(state);
        applyMusic();
        var status = document.querySelector("[data-lyrics-status]");
        if (status) status.textContent = "Loaded lyrics from " + file.name + ".";
      };
      reader.readAsText(file);
    });
  }

  var mp3Input = document.getElementById("setting-mp3");
  if (mp3Input) {
    mp3Input.addEventListener("change", function () {
      var file = mp3Input.files && mp3Input.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var data = String(reader.result || "");
        if (data.length > 4200000) {
          var status = document.querySelector("[data-lyrics-status]");
          if (status) status.textContent = "File is too large to save. Use a direct .mp3 URL instead.";
          return;
        }
        state.audioSrc = data;
        state.songTitle = file.name.replace(/\.[^.]+$/, "");
        state.musicEmbed = "";
        saveSettings(state);
        applyMusic();
        var played = audioEl.play();
        if (played && played.catch) played.catch(function () { /* Autoplay may be blocked. */ });
        var note = document.querySelector("[data-lyrics-status]");
        if (note) note.textContent = "Saved " + file.name + " in this browser.";
      };
      reader.readAsDataURL(file);
    });
  }

  function findAudio() {
    var status = document.querySelector("[data-lyrics-status]");
    var query = form && form.elements.songLink
      ? form.elements.songLink.value.trim()
      : state.songLink;
    if (!query) {
      if (status) status.textContent = "Enter a Track - Artist name first.";
      return;
    }
    if (status) status.textContent = "Searching for audio…";
    fetch("https://itunes.apple.com/search?term=" + encodeURIComponent(query) + "&entity=song&limit=5")
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
      .then(function (data) {
        var result = (data.results || []).filter(function (item) { return item.previewUrl; })[0];
        if (!result) throw new Error("No preview");
        state.audioSrc = result.previewUrl;
        state.musicArt = String(result.artworkUrl100 || "").replace("100x100bb", "600x600bb");
        state.musicEmbed = "";
        state.songTitle = result.trackName || state.songTitle;
        state.songArtist = result.artistName || state.songArtist;
        saveSettings(state);
        applyMusic();
        if (status) status.textContent = "Loaded a 30-second audio preview.";
      })
      .catch(function () {
        if (status) status.textContent = "No audio found. Try a direct .mp3 URL instead.";
      });
  }

  var findAudioButton = document.querySelector("[data-find-audio]");
  if (findAudioButton) findAudioButton.addEventListener("click", findAudio);

  if (shuffleBtn) shuffleBtn.addEventListener("click", playRandomTrack);

  if (playBtn && audioEl) {
    playBtn.addEventListener("click", function () {
      if (audioEl.paused) {
        var playing = audioEl.play();
        if (playing && playing.catch) playing.catch(function () { /* Autoplay may be blocked. */ });
      } else {
        audioEl.pause();
      }
    });
    audioEl.addEventListener("play", function () { playBtn.classList.add("is-playing"); });
    audioEl.addEventListener("pause", function () { playBtn.classList.remove("is-playing"); });
    audioEl.addEventListener("ended", function () { playBtn.classList.remove("is-playing"); });
    audioEl.addEventListener("loadedmetadata", function () {
      if (durationEl) durationEl.textContent = formatTime(audioEl.duration);
    });
    audioEl.addEventListener("timeupdate", function () {
      if (currentEl) currentEl.textContent = formatTime(audioEl.currentTime);
      if (seekEl && audioEl.duration) {
        seekEl.value = String(Math.round(audioEl.currentTime / audioEl.duration * 1000));
      }
    });
    if (seekEl) {
      seekEl.addEventListener("input", function () {
        if (!audioEl.duration) return;
        audioEl.currentTime = Number(seekEl.value) / 1000 * audioEl.duration;
      });
    }
    if (volumeEl) {
      volumeEl.addEventListener("input", function () { audioEl.volume = Number(volumeEl.value); });
      audioEl.volume = Number(volumeEl.value);
    }
    if (muteBtn) {
      muteBtn.addEventListener("click", function () {
        audioEl.muted = !audioEl.muted;
        muteBtn.setAttribute("aria-label", audioEl.muted ? "Unmute" : "Mute");
      });
    }
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-prev], [data-next]"), function (button) {
    button.addEventListener("click", function () {
      var direction = button.hasAttribute("data-prev") ? -1 : 1;
      if (playlistTracks.length) {
        var next = currentTrackIndex + direction;
        currentTrackIndex = (next + playlistTracks.length) % playlistTracks.length;
        audioEl.src = playlistTracks[currentTrackIndex];
        if (stateEl) stateEl.textContent = "Track " + (currentTrackIndex + 1) + " / " + playlistTracks.length;
        var played = audioEl.play();
        if (played && played.catch) played.catch(function () { /* Autoplay may be blocked. */ });
      } else if (audioEl.duration) {
        audioEl.currentTime = Math.max(0, Math.min(audioEl.duration, audioEl.currentTime + direction * 10));
      }
    });
  });

  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var discordId = form.elements.discordId.value.trim();
      if (discordId && !/^\d{15,20}$/.test(discordId)) {
        if (statusMessage) statusMessage.textContent = "Discord ID must be 15–20 digits.";
        return;
      }
      var nextSong = form.elements.songLink.value.trim();
      var submittedEmbed = form.elements.musicEmbed.value.trim();
      var clearEmbed = directAudioUrl(nextSong) ||
        (nextSong !== state.songLink && submittedEmbed === state.musicEmbed);

      applySettings({
        name: form.elements.name.value.trim() || DEFAULTS.name,
        handle: form.elements.handle.value.trim(),
        bio: form.elements.bio.value.trim() || DEFAULTS.bio,
        status: form.elements.status.value.trim(),
        initials: form.elements.initials.value.trim() || DEFAULTS.initials,
        avatarSrc: form.elements.avatarSrc.value.trim() || DEFAULTS.avatarSrc,
        wallpaper: form.elements.wallpaper.value.trim() || DEFAULTS.wallpaper,
        settingsApi: form.elements.settingsApi.value.trim(),
        discordId: discordId,
        connections: draftConnections
          .filter(function (item) { return item.name.trim() || item.url.trim(); })
          .map(function (item) {
            return {
              name: item.name.trim() || "Connection",
              handle: item.handle.trim(),
              url: item.url.trim()
            };
          }),
        projects: draftProjects
          .filter(function (item) { return item.title.trim() || item.url.trim(); })
          .map(function (item) {
            return {
              title: item.title.trim() || "Project",
              description: item.description.trim(),
              url: item.url.trim(),
              tags: item.tags.trim()
            };
          }),
        audioSrc: form.elements.audioSrc.value.trim() || DEFAULTS.audioSrc,
        musicArt: state.musicArt,
        musicLink: form.elements.musicLink.value.trim(),
        musicEmbed: clearEmbed ? "" : submittedEmbed,
        playlist: form.elements.playlist.value.trim(),
        songLink: nextSong,
        songTitle: state.songTitle,
        songArtist: state.songArtist,
        lyrics: state.lyrics
      });
      widgets.forEach(function (widget) {
        var id = widget.getAttribute("data-widget");
        var checkbox = form.querySelector('[data-movable="' + id + '"]');
        if (checkbox) movable[id] = checkbox.checked;
      });
      saveMovable();
      applyMovableStates();
      if (statusMessage) statusMessage.textContent = "Saved in this browser.";
      closeSettings();
    });

    var resetButton = document.querySelector("[data-settings-reset]");
    if (resetButton) {
      resetButton.addEventListener("click", function () {
        var defaults = Object.assign({}, DEFAULTS, {
          connections: DEFAULTS.connections.map(function (item) { return Object.assign({}, item); }),
          projects: DEFAULTS.projects.map(function (item) { return Object.assign({}, item); })
        });
        applySettings(defaults);
        fillForm(state);
        widgets.forEach(function (widget) {
          movable[widget.getAttribute("data-widget")] = true;
        });
        saveMovable();
        applyMovableStates();
        if (statusMessage) statusMessage.textContent = "Reset to defaults.";
      });
    }
  }

  var refreshButton = document.querySelector("[data-activity-refresh]");
  if (refreshButton) {
    refreshButton.addEventListener("click", function () {
      loadDiscord(state.discordId);
    });
  }

  /* Widget board: two independent reorderable columns ------------------ */
  var board = document.querySelector("[data-board]");
  var widgets = board ? Array.prototype.slice.call(board.querySelectorAll("[data-widget]")) : [];
  var mobile = window.matchMedia ? window.matchMedia("(max-width: 820px)") : { matches: false };
  var DESKTOP_ORDER_KEY = "personal-profile-desktop-order-v5";
  var MOBILE_ORDER_KEY = "personal-profile-mobile-order";
  var MOVABLE_KEY = "personal-profile-movable-widgets";

  function widgetById(id) {
    for (var i = 0; i < widgets.length; i += 1) {
      if (widgets[i].getAttribute("data-widget") === id) return widgets[i];
    }
    return null;
  }

  var DEFAULT_DESKTOP_ORDER = ["about", "projects", "links", "activity", "clock", "music", "songlink"];

  function loadOrder(key) {
    var saved = [];
    try {
      var raw = window.localStorage.getItem(key);
      if (raw) saved = JSON.parse(raw) || [];
    } catch (error) {
      /* Use the default order. */
    }
    var defaults = key === DESKTOP_ORDER_KEY
      ? DEFAULT_DESKTOP_ORDER.filter(function (id) { return !!widgetById(id); })
      : widgets.map(function (widget) { return widget.getAttribute("data-widget"); });
    var result = Array.isArray(saved)
      ? saved.filter(function (id) { return defaults.indexOf(id) !== -1; })
      : [];
    defaults.forEach(function (id) {
      if (result.indexOf(id) === -1) result.push(id);
    });
    return result;
  }

  var desktopOrder = loadOrder(DESKTOP_ORDER_KEY);
  var mobileOrder = loadOrder(MOBILE_ORDER_KEY);

  /* Desktop widget sizes ---------------------------------------------- */
  var SIZES_KEY = "personal-profile-widget-sizes-v5";
  var SIZE_OPTIONS = [4, 6, 8, 12];
  var DEFAULT_SIZES = { about: 4, projects: 4, links: 4, activity: 6, clock: 6, music: 12, songlink: 6 };

  function loadSizes() {
    var saved = {};
    try {
      var raw = window.localStorage.getItem(SIZES_KEY);
      if (raw) saved = JSON.parse(raw) || {};
    } catch (error) { /* Use defaults. */ }
    var result = {};
    widgets.forEach(function (widget) {
      var id = widget.getAttribute("data-widget");
      var value = saved[id];
      result[id] = SIZE_OPTIONS.indexOf(value) !== -1 ? value : (DEFAULT_SIZES[id] || 6);
    });
    return result;
  }

  var sizes = loadSizes();

  var SIZE_OVERRIDE_KEY = "personal-profile-size-overrides";
  var sizeOverrides = {};
  try {
    var overrideRaw = window.localStorage.getItem(SIZE_OVERRIDE_KEY);
    if (overrideRaw) sizeOverrides = JSON.parse(overrideRaw) || {};
  } catch (error) { /* No overrides saved. */ }

  function saveSizeOverrides() {
    try {
      window.localStorage.setItem(SIZE_OVERRIDE_KEY, JSON.stringify(sizeOverrides));
    } catch (error) { /* Overrides still apply for this visit. */ }
  }

  function saveSizes() {
    try {
      window.localStorage.setItem(SIZES_KEY, JSON.stringify(sizes));
    } catch (error) { /* Sizes still apply for this visit. */ }
  }

  function applyWidgetSizes() {
    widgets.forEach(function (widget) {
      var id = widget.getAttribute("data-widget");
      widget.style.setProperty("--span", String(sizes[id] || 6));
    });
  }

  function buildSizeList() {
    var list = document.querySelector("[data-size-list]");
    if (!list) return;
    list.textContent = "";
    widgets.forEach(function (widget) {
      var id = widget.getAttribute("data-widget");
      var label = document.createElement("label");
      label.className = "size-item";
      var name = document.createElement("span");
      name.className = "size-name";
      name.textContent = widget.getAttribute("data-title") || id;
      var select = document.createElement("select");
      select.setAttribute("aria-label", "Width of " + name.textContent + " on desktop");
      SIZE_OPTIONS.forEach(function (value) {
        var option = document.createElement("option");
        option.value = String(value);
        option.textContent = value === 4 ? "Narrow" : value === 6 ? "Medium" : value === 8 ? "Wide" : "Full";
        if (sizes[id] === value) option.selected = true;
        select.appendChild(option);
      });
      select.addEventListener("change", function () {
        sizes[id] = Number(select.value);
        sizeOverrides[id] = true;
        saveSizeOverrides();
        saveSizes();
        applyWidgetSizes();
        applyDesktopGrid();
      });
      label.appendChild(name);
      label.appendChild(select);
      list.appendChild(label);
    });
  }

  function currentMode() { return mobile.matches ? "mobile" : "desktop"; }
  function orderFor(mode) { return mode === "mobile" ? mobileOrder : desktopOrder; }
  function keyFor(mode) { return mode === "mobile" ? MOBILE_ORDER_KEY : DESKTOP_ORDER_KEY; }

  function saveOrder(mode) {
    try {
      window.localStorage.setItem(keyFor(mode), JSON.stringify(orderFor(mode)));
    } catch (error) {
      /* Order still applies for this visit. */
    }
  }

  function applyDesktopGrid() {
    if (mobile.matches) {
      widgets.forEach(function (widget) {
        widget.style.gridColumn = "";
        widget.style.gridRow = "";
      });
      return;
    }
    var row = 1;
    var col = 1;
    desktopOrder.forEach(function (id) {
      var widget = widgetById(id);
      if (!widget) return;
      var span = Math.min(12, Math.max(1, sizes[id] || 6));
      if (col + span > 13) {
        row += 1;
        col = 1;
      }
      widget.style.gridColumn = col + " / span " + span;
      widget.style.gridRow = String(row);
      col += span;
    });

    var discord = widgetById("activity");
    var clock = widgetById("clock");
    var music = widgetById("music");
    if (discord && clock && music) {
      discord.style.gridColumn = "1 / span 6";
      discord.style.gridRow = "2 / span 2";
      clock.style.gridColumn = "7 / span 6";
      clock.style.gridRow = "2";
      music.style.gridColumn = "7 / span 6";
      music.style.gridRow = "3";
    }
  }

  function applyWidgetOrder() {
    var order = orderFor(currentMode());
    widgets.forEach(function (widget) {
      var index = order.indexOf(widget.getAttribute("data-widget"));
      widget.style.order = index === -1 ? 999 : index;
    });
    applyDesktopGrid();
  }

  function reorderInMode(id, direction, mode) {
    var order = orderFor(mode);
    var index = order.indexOf(id);
    var target = index + direction;
    if (index === -1 || target < 0 || target >= order.length) return;
    order.splice(target, 0, order.splice(index, 1)[0]);
    saveOrder(mode);
    applyWidgetOrder();
    renderOrderLists();
  }

  function reorderWidget(id, direction) {
    reorderInMode(id, direction, currentMode());
  }

  function loadMovable() {
    var saved = {};
    try {
      var raw = window.localStorage.getItem(MOVABLE_KEY);
      if (raw) saved = JSON.parse(raw) || {};
    } catch (error) { /* Default: every widget is movable. */ }
    var result = {};
    widgets.forEach(function (widget) {
      var id = widget.getAttribute("data-widget");
      result[id] = typeof saved[id] === "boolean" ? saved[id] : true;
    });
    return result;
  }

  var movable = loadMovable();

  function saveMovable() {
    try {
      window.localStorage.setItem(MOVABLE_KEY, JSON.stringify(movable));
    } catch (error) { /* Lock state still applies for this visit. */ }
  }

  function applyMovableStates() {
    widgets.forEach(function (widget) {
      var id = widget.getAttribute("data-widget");
      var isMovable = movable[id] !== false;
      widget.classList.toggle("is-locked", !isMovable);
      var titleText = widget.getAttribute("data-title") || "widget";
      var lock = widget.querySelector(".widget-lock");
      if (lock) {
        lock.textContent = isMovable ? "🔓" : "🔒";
        lock.setAttribute("aria-pressed", String(!isMovable));
        lock.setAttribute("aria-label", (isMovable ? "Lock" : "Unlock") + " " + titleText + " widget");
      }
    });
  }

  function renderOrderList(list, order, mode) {
    if (!list) return;
    list.textContent = "";
    order.forEach(function (id, index) {
      var widget = widgetById(id);
      var titleText = widget ? (widget.getAttribute("data-title") || id) : id;
      var row = document.createElement("div");
      row.className = "mobile-order-item";

      var name = document.createElement("span");
      name.className = "order-name";
      name.textContent = titleText;

      var up = document.createElement("button");
      up.type = "button";
      up.className = "mini-button";
      up.textContent = "↑ Up";
      up.disabled = index === 0;
      up.setAttribute("aria-label", "Move " + titleText + " earlier on " + mode);
      up.addEventListener("click", function () { reorderInMode(id, -1, mode); });

      var down = document.createElement("button");
      down.type = "button";
      down.className = "mini-button";
      down.textContent = "↓ Down";
      down.disabled = index === order.length - 1;
      down.setAttribute("aria-label", "Move " + titleText + " later on " + mode);
      down.addEventListener("click", function () { reorderInMode(id, 1, mode); });

      row.appendChild(name);
      row.appendChild(up);
      row.appendChild(down);
      list.appendChild(row);
    });
  }

  function renderOrderLists() {
    renderOrderList(document.querySelector("[data-desktop-order-list]"), desktopOrder, "desktop");
    renderOrderList(document.querySelector("[data-mobile-order-list]"), mobileOrder, "mobile");
  }

  function attachGripDrag(grip, widget) {
    var id = widget.getAttribute("data-widget");

    grip.addEventListener("keydown", function (event) {
      if (movable[id] === false) return;
      if (event.key === "ArrowUp") {
        event.preventDefault();
        reorderWidget(id, -1);
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        reorderWidget(id, 1);
      }
    });

    grip.addEventListener("pointerdown", function (event) {
      if (event.button !== 0 || movable[id] === false) return;
      event.preventDefault();
      grip.setPointerCapture(event.pointerId);
      widget.classList.add("is-dragging");
      var order = orderFor(currentMode());

      var moveFrame = null;
      var lastY = 0;

      function move(pointerEvent) {
        lastY = pointerEvent.clientY;
        if (moveFrame) return;
        moveFrame = window.requestAnimationFrame(function () {
          moveFrame = null;
          var others = widgets.filter(function (item) { return item !== widget; });
          var targetIndex = order.indexOf(id);
          for (var i = 0; i < others.length; i += 1) {
            var rect = others[i].getBoundingClientRect();
            if (lastY < rect.top + rect.height / 2) {
              var otherId = others[i].getAttribute("data-widget");
              var otherIndex = order.indexOf(otherId);
              if (otherIndex !== -1 && otherIndex !== targetIndex) {
                order.splice(targetIndex, 1);
                order.splice(otherIndex, 0, id);
                applyWidgetOrder();
                targetIndex = otherIndex;
              }
              break;
            }
          }
        });
      }

      function end() {
        if (moveFrame) window.cancelAnimationFrame(moveFrame);
        grip.removeEventListener("pointermove", move);
        grip.removeEventListener("pointerup", end);
        grip.removeEventListener("pointercancel", end);
        widget.classList.remove("is-dragging");
        saveOrder(currentMode());
        renderOrderLists();
      }

      grip.addEventListener("pointermove", move);
      grip.addEventListener("pointerup", end);
      grip.addEventListener("pointercancel", end);
    });
  }

  function buildToolbars() {
    widgets.forEach(function (widget) {
      var body = document.createElement("div");
      body.className = "widget-body";
      while (widget.firstChild) body.appendChild(widget.firstChild);
      widget.appendChild(body);
    });
  }

  function resetOrder(mode) {
    var order = orderFor(mode);
    order.length = 0;
    var source = mode === "desktop" ? DEFAULT_DESKTOP_ORDER : widgets.map(function (widget) {
      return widget.getAttribute("data-widget");
    });
    source.forEach(function (id) {
      if (widgetById(id)) order.push(id);
    });
    saveOrder(mode);
    renderOrderLists();
    applyWidgetOrder();
  }

  if (board) {
    buildToolbars();
    applyMovableStates();
    renderOrderLists();
    buildSizeList();
    applyWidgetSizes();
    applyWidgetOrder();
    if (mobile.addEventListener) mobile.addEventListener("change", applyWidgetOrder);
    else if (mobile.addListener) mobile.addListener(applyWidgetOrder);
  }

  var resetLayoutButton = document.querySelector("[data-reset-layout]");
  if (resetLayoutButton) {
    resetLayoutButton.addEventListener("click", function () { resetOrder("desktop"); });
  }

  var mobileResetButton = document.querySelector("[data-mobile-reset]");
  if (mobileResetButton) {
    mobileResetButton.addEventListener("click", function () { resetOrder("mobile"); });
  }

  /* Subtle wallpaper parallax ----------------------------------------- */
  var scrollTicking = false;
  window.addEventListener("scroll", function () {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(function () {
      var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      var progress = Math.max(0, Math.min(1, window.scrollY / max));
      document.body.style.setProperty("--scroll", String(progress));
      scrollTicking = false;
    });
  });

  /* Interactive badge: drag, spring, lanyard and sheen (no 3D library) -- */
  var namecard = document.querySelector("[data-namecard]");
  var lanyardBand = document.querySelector("[data-lanyard-band]");
  var lanyardJoints = document.querySelectorAll("[data-joint]");
  if (namecard && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var cardState = {
      rx: 0, ry: 0, targetX: 0, targetY: 0,
      x: 0, y: -26, vx: 0, vy: 0,
      dragging: false, pointerX: 0, pointerY: 0, originX: 0, originY: 0
    };
    var cardFrame = null;

    function updateLanyard() {
      if (!lanyardBand) return;
      var startX = 120;
      var startY = 6;
      var endX = 120 + cardState.x * .55;
      var endY = 104 + cardState.y * .5;
      var controlX = 120 + cardState.x * .3;
      var controlY = 56 + cardState.y * .25;
      lanyardBand.setAttribute("d", "M" + startX + " " + startY + " Q " +
        controlX.toFixed(1) + " " + controlY.toFixed(1) + " " +
        endX.toFixed(1) + " " + endY.toFixed(1));

      Array.prototype.forEach.call(lanyardJoints, function (joint, index) {
        var t = (index + 1) / (lanyardJoints.length + 1);
        var inverse = 1 - t;
        var x = inverse * inverse * startX + 2 * inverse * t * controlX + t * t * endX;
        var y = inverse * inverse * startY + 2 * inverse * t * controlY + t * t * endY;
        joint.setAttribute("cx", x.toFixed(1));
        joint.setAttribute("cy", y.toFixed(1));
      });
    }

    function renderCard() {
      cardState.rx += (cardState.targetX - cardState.rx) * .16;
      cardState.ry += (cardState.targetY - cardState.ry) * .16;

      if (!cardState.dragging) {
        cardState.vx = (cardState.vx - cardState.x * .035) * .86;
        cardState.vy = (cardState.vy - cardState.y * .035) * .86;
        cardState.x += cardState.vx;
        cardState.y += cardState.vy;
      }

      namecard.style.setProperty("--rx", cardState.rx.toFixed(2));
      namecard.style.setProperty("--ry", cardState.ry.toFixed(2));
      namecard.style.transform =
        "translate3d(" + cardState.x.toFixed(1) + "px," + cardState.y.toFixed(1) + "px,0)" +
        " rotateZ(" + (cardState.x * -.08).toFixed(2) + "deg)" +
        " rotateX(" + cardState.ry.toFixed(2) + "deg) rotateY(" + cardState.rx.toFixed(2) + "deg)";
      updateLanyard();

      var moving = cardState.dragging ||
        Math.abs(cardState.targetX - cardState.rx) > .01 ||
        Math.abs(cardState.targetY - cardState.ry) > .01 ||
        Math.abs(cardState.vx) > .01 || Math.abs(cardState.vy) > .01 ||
        Math.abs(cardState.x) > .01 || Math.abs(cardState.y) > .01;
      cardFrame = moving ? window.requestAnimationFrame(renderCard) : null;
    }

    function queueCard() {
      if (!cardFrame) cardFrame = window.requestAnimationFrame(renderCard);
    }

    function settleCard() {
      cardState.dragging = false;
      namecard.classList.remove("is-dragging");
      cardState.targetX = 0;
      cardState.targetY = 0;
      queueCard();
    }

    namecard.addEventListener("pointermove", function (event) {
      var rect = namecard.getBoundingClientRect();
      var px = (event.clientX - rect.left) / rect.width;
      var py = (event.clientY - rect.top) / rect.height;
      namecard.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
      namecard.style.setProperty("--my", (py * 100).toFixed(1) + "%");
      cardState.targetX = (px - .5) * 18;
      cardState.targetY = (py - .5) * -14;
      if (cardState.dragging) {
        cardState.x = Math.max(-120, Math.min(120, cardState.originX + event.clientX - cardState.pointerX));
        cardState.y = Math.max(-80, Math.min(80, cardState.originY + event.clientY - cardState.pointerY));
      }
      queueCard();
    });

    namecard.addEventListener("pointerdown", function (event) {
      if (event.button !== 0) return;
      event.preventDefault();
      cardState.dragging = true;
      cardState.pointerX = event.clientX;
      cardState.pointerY = event.clientY;
      cardState.originX = cardState.x;
      cardState.originY = cardState.y;
      cardState.vx = 0;
      cardState.vy = 0;
      namecard.classList.add("is-dragging");
      namecard.setPointerCapture(event.pointerId);
      queueCard();
    });

    namecard.addEventListener("pointerup", settleCard);
    namecard.addEventListener("pointercancel", settleCard);
    namecard.addEventListener("pointerleave", function () {
      if (!cardState.dragging) settleCard();
    });
    namecard.addEventListener("keydown", function (event) {
      var step = event.shiftKey ? 8 : 4;
      if (event.key === "ArrowLeft") cardState.targetX = Math.max(-18, cardState.targetX - step);
      else if (event.key === "ArrowRight") cardState.targetX = Math.min(18, cardState.targetX + step);
      else if (event.key === "ArrowUp") cardState.targetY = Math.min(14, cardState.targetY + step);
      else if (event.key === "ArrowDown") cardState.targetY = Math.max(-14, cardState.targetY - step);
      else if (event.key === "Escape") { cardState.targetX = 0; cardState.targetY = 0; }
      else return;
      event.preventDefault();
      queueCard();
    });
    namecard.addEventListener("blur", settleCard);
    queueCard();
  }

  /* Cursor-following glow on pill buttons ------------------------------ */
  Array.prototype.forEach.call(document.querySelectorAll(".glow-button, .glow-surface"), function (button) {
    if (!button.querySelector(".gradient")) {
      var gradient = document.createElement("div");
      gradient.className = "gradient";
      button.appendChild(gradient);
    }
    button.addEventListener("pointermove", function (event) {
      var rect = button.getBoundingClientRect();
      var x = event.clientX - rect.left;
      var y = event.clientY - rect.top;
      var ratio = Math.max(0, Math.min(1, x / Math.max(1, rect.width)));
      button.style.setProperty("--pointer-x", x.toFixed(1) + "px");
      button.style.setProperty("--pointer-y", y.toFixed(1) + "px");
      button.style.setProperty("--glow-a", (1 - ratio).toFixed(2));
      button.style.setProperty("--glow-b", ratio.toFixed(2));
    });
    button.addEventListener("pointerenter", function () {
      button.style.setProperty("--button-glow-opacity", ".9");
    });
    button.addEventListener("pointerleave", function () {
      button.style.setProperty("--button-glow-opacity", "0");
    });
  });

  /* Nav click highlights the target widget ----------------------------- */
  Array.prototype.forEach.call(document.querySelectorAll(".site-nav a[href^='#']"), function (link) {
    link.addEventListener("click", function (event) {
      var id = link.getAttribute("href").slice(1);
      var target = document.getElementById(id);
      if (!target) return;
      event.preventDefault();
      var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      target.classList.remove("is-highlighted");
      void target.offsetWidth;
      target.classList.add("is-highlighted");
      window.setTimeout(function () {
        target.classList.remove("is-highlighted");
      }, 1000);
      if (window.history.replaceState) window.history.replaceState(null, "", "#" + id);
    });
  });

  /* Bash-style intro --------------------------------------------------- */
  (function () {
    var boot = document.querySelector("[data-boot]");
    var cmd = document.querySelector("[data-boot-cmd]");
    if (!boot || !cmd) return;
    var text = "cat ~/profile.md";
    var index = 0;
    var finished = false;
    var started = false;

    function finish() {
      if (finished) return;
      finished = true;
      cmd.textContent = text;
      boot.classList.add("is-done");
      window.setTimeout(function () {
        if (boot.parentNode) boot.remove();
      }, 500);
    }

    function type() {
      if (finished || !started) return;
      if (index >= text.length) {
        window.setTimeout(finish, 450);
        return;
      }
      cmd.textContent += text.charAt(index);
      index += 1;
      window.setTimeout(type, 34);
    }

    function begin() {
      if (started) return;
      started = true;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) finish();
      else type();
    }

    boot.addEventListener("click", begin);
    document.addEventListener("keydown", function (event) {
      if (event.key !== "Enter" && event.key !== "Escape") return;
      if (started) finish();
      else begin();
    });
  })();

  /* Clock — Asia/Ho_Chi_Minh (UTC+07:00) ------------------------------- */
  var secondsRing = document.querySelector("[data-clock-seconds]");
  var minutesRing = document.querySelector("[data-clock-minutes]");
  var hourText = document.querySelector("[data-clock-hour]");
  var minuteText = document.querySelector("[data-clock-minute]");
  var dateText = document.querySelector("[data-clock-date]");
  var digitalText = document.querySelector("[data-clock-digital]");

  if (secondsRing && minutesRing) {
    for (var tick = 0; tick < 60; tick += 1) {
      var secSpike = document.createElement("i");
      var minSpike = document.createElement("i");
      secSpike.className = "spike";
      minSpike.className = "spike";
      secSpike.style.setProperty("--rotate", (tick * 6) + "deg");
      minSpike.style.setProperty("--rotate", (tick * 6) + "deg");
      var label = tick % 5 === 0 ? String(tick / 5) : "";
      secSpike.setAttribute("data-i", label);
      minSpike.setAttribute("data-i", label);
      secondsRing.appendChild(secSpike);
      minutesRing.appendChild(minSpike);
    }
  }

  function updateVietnamClock() {
    var now = new Date();
    var local = new Date(now.getTime() + 7 * 60 * 60 * 1000);
    var hours = local.getUTCHours();
    var minutes = local.getUTCMinutes();
    var seconds = local.getUTCSeconds();

    if (hourText) hourText.textContent = String(hours % 12 || 12);
    if (minuteText) minuteText.textContent = String(minutes).padStart(2, "0");
    if (secondsRing) secondsRing.style.setProperty("--dRotate", (seconds * 6) + "deg");
    if (minutesRing) minutesRing.style.setProperty("--dRotate", ((minutes + seconds / 60) * 6).toFixed(2) + "deg");
    if (digitalText) {
      digitalText.textContent = [hours, minutes, seconds].map(function (value) {
        return String(value).padStart(2, "0");
      }).join(":");
    }
    if (dateText) {
      dateText.textContent = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Ho_Chi_Minh",
        weekday: "short",
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
      }).format(now);
    }
  }

  if (secondsRing || digitalText) {
    updateVietnamClock();
    window.setInterval(updateVietnamClock, 1000);
  }

  /* Initial render: apply saved settings exactly like Save does -------- */
  applySettings(state);

  var publishButton = document.querySelector("[data-publish]");
  if (publishButton) {
    publishButton.addEventListener("click", function () {
      var api = (form.elements.settingsApi.value || "").trim().replace(/\/$/, "");
      var token = document.getElementById("setting-token").value;
      var status = document.querySelector("[data-publish-status]");
      if (!/^https:\/\//i.test(api)) {
        if (status) status.textContent = "Enter a valid HTTPS settings API URL.";
        return;
      }
      if (!token) {
        if (status) status.textContent = "Enter your publish token.";
        return;
      }
      form.requestSubmit();
      fetch(api + "/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
        body: JSON.stringify(state)
      })
        .then(function (response) {
          if (!response.ok) throw new Error("HTTP " + response.status);
          if (status) status.textContent = "Settings published for every visitor.";
        })
        .catch(function () {
          if (status) status.textContent = "Publish failed. Check the API URL and token.";
        });
    });
  }

  var exportButton = document.querySelector("[data-export-settings]");
  if (exportButton) {
    exportButton.addEventListener("click", function () {
      var blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      var url = URL.createObjectURL(blob);
      var link = document.createElement("a");
      link.href = url;
      link.download = "profile-settings.json";
      link.click();
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      var status = document.querySelector("[data-publish-status]");
      if (status) status.textContent = "Downloaded profile-settings.json — commit it to GitHub to publish.";
    });
  }

  // The committed static file is the source of truth for all visitors.
  fetch("profile-settings.json")
    .then(function (response) { return response.ok ? response.json() : null; })
    .then(function (data) {
      if (!data || !Object.keys(data).length) return;
      state = Object.assign({}, state, data);
      saveSettings(state);
      applySettings(state);
    })
    .catch(function () { /* Static file is optional. */ });

  // Like the reference site: browsers require a gesture before audio plays.
  // Any click OR key press starts it; the first gesture removes both listeners.
  if (audioEl) {
    audioEl.volume = 0.25;
    function startAudioOnGesture() {
      if (audioEl.paused) {
        var started = audioEl.play();
        if (started && started.catch) started.catch(function () { /* Gesture may be ignored. */ });
      }
      document.removeEventListener("click", startAudioOnGesture);
      document.removeEventListener("keydown", startAudioOnGesture);
    }
    document.addEventListener("click", startAudioOnGesture);
    document.addEventListener("keydown", startAudioOnGesture);
  }
})();
