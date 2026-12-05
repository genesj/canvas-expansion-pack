// Generated from vendor/Canvas-LMS-Mods/canvas-mods/accounts/home-courses-search/feature-enhance-search-results/enhance-search-results-courses.js by tools/sync-vendor.mjs. Do not edit;
// change patches/canvas-lms-mods/ or tools/vendor.config.mjs instead.
(() => {
  // Canvas Expansion Pack: names and titles from Canvas are shown as text.
  const skiEscapeHtml = (text) =>
    String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  if (/^\/accounts\/[0-9]+\??[^\/]*\/?$/.test(window.location.pathname)) {
    chrome.storage.local.get(
      {
        adminCoursesConcludedIcon: true,
        adminCoursesCourseCode: true,
        adminCoursesPeopleLink: true,
        adminCoursesSubaccountLink: false,
        adminCoursesGradesButton: true,
        adminCoursesAdditionalSearchInputs: true,
      },
      async function (items) {
        if (
          items.adminCoursesConcludedIcon ||
          items.adminCoursesCourseCode ||
          items.adminCoursesPeopleLink ||
          items.adminCoursesSubaccountLink ||
          items.adminCoursesGradesButton
        ) {
          if (items.adminCoursesSubaccountLink) {
            const canManageAccountSettings = await hasPermission(
              "manage_account_settings"
            );
            watchForTable(
              items.adminCoursesConcludedIcon,
              items.adminCoursesCourseCode,
              items.adminCoursesPeopleLink,
              canManageAccountSettings,
              items.adminCoursesGradesButton
            );
          } else {
            watchForTable(
              items.adminCoursesConcludedIcon,
              items.adminCoursesCourseCode,
              items.adminCoursesPeopleLink,
              items.adminCoursesSubaccountLink,
              items.adminCoursesGradesButton
            );
          }
        }
      }
    );
  }

  function getCurrentCourses() {
    let courses = {};
    const url = new URL(
      `${window.location.protocol}//${window.location.hostname}/api/v1${
        window.location.pathname
      }/courses${
        window.location.search.length > 0 ? window.location.search : "?"
      }`
    );
    const searchParams = url.searchParams.keys();
    for (let param of searchParams) {
      if (url.searchParams.get(param) === "") {
        url.searchParams.delete(param);
      }
    }
    url.searchParams.set("include[]", "concluded");
    url.searchParams.set("per_page", 15);
    if (!url.searchParams.has("sort")) {
      url.searchParams.set("sort", "sis_course_id");
    }
    if (!url.searchParams.has("order")) {
      url.searchParams.set("order", "asc");
    }
    if (!url.searchParams.has("search_by")) {
      url.searchParams.set("search_by", "course");
    }
    url.searchParams.append("include[]", "ui_invoked");
    url.searchParams.append("teacher_limit", 25);
    return fetch(url)
      .then((response) => {
        return response.json();
      })
      .then((data) => {
        for (let course of data) {
          courses[`${course["id"]}`] = course;
        }
        return courses;
      })
      .catch((error) => {
        console.error(`Error: ${error}`);
        return courses;
      });
  }

  function getCourse(courseId) {
    let course = {};
    const url = new URL(
      `${window.location.protocol}//${window.location.hostname}/api/v1${window.location.pathname}/courses/${courseId}`
    );
    return fetch(url)
      .then((response) => {
        return response.json();
      })
      .then((data) => {
        return data;
      })
      .catch((error) => {
        console.error(`Error: ${error}`);
        return course;
      });
  }

  function getPermissions() {
    let userPermissions = {};
    const url = new URL(
      `${window.location.protocol}//${window.location.hostname}/api/v1/accounts/self/permissions`
    );
    return fetch(url)
      .then((response) => {
        return response.json();
      })
      .then((data) => {
        return data;
      })
      .catch((error) => {
        console.error(`Error: ${error}`);
        return userPermissions;
      });
  }

  async function hasPermission(permission) {
    const userPermissions = await getPermissions();
    return permission in userPermissions && userPermissions[permission];
  }

  async function watchForTable(
    addConcludedIndicator,
    addCourseCode,
    addPeopleLink,
    addSubaccountLink,
    addViewGradesButton
  ) {
    let currentUrl = window.location.href;
    let courses = await getCurrentCourses();
    const searchTable = document.querySelector("div#content > div > table");
    if (!searchTable) {
      if (SKI_DEBUG_MODE) {
        console.log("Course search table not yet loaded. Watching for table.");
      }
      const observer = new MutationObserver(() => {
        const loadedSearchTable = document.querySelector(
          "div#content > div > table"
        );
        if (loadedSearchTable) {
          if (SKI_DEBUG_MODE) {
            console.log("Search table now added.  Watching for rows.");
          }
          observer.disconnect();
          const tableObserver = new MutationObserver(async (mutations) => {
            for (let mutationRecord of mutations) {
              let newNodes = mutationRecord.addedNodes;
              for (let newNode of newNodes) {
                if (newNode.nodeName == "TR") {
                  const courseNameLink = newNode.querySelector(
                    "td > a[href*='/courses/']"
                  );
                  if (courseNameLink) {
                    const canvasCourseCode = courseNameLink.href
                      .split("/")
                      .pop();
                    if (canvasCourseCode && !(canvasCourseCode in courses)) {
                      if (window.location.href != currentUrl) {
                        courses = await getCurrentCourses();
                        currentUrl = window.location.href;
                        if (!(canvasCourseCode in courses)) {
                          const currentCourse = await getCourse(
                            canvasCourseCode
                          );
                          courses[canvasCourseCode] = currentCourse;
                        }
                      } else {
                        const currentCourse = await getCourse(canvasCourseCode);
                        courses[canvasCourseCode] = currentCourse;
                      }
                    }
                    if (SKI_DEBUG_MODE) {
                      console.log("Courses potentially on page:");
                      console.log(courses);
                    }
                    if (canvasCourseCode in courses) {
                      const course = courses[canvasCourseCode];
                      updateRow(
                        newNode,
                        course,
                        addConcludedIndicator,
                        addCourseCode,
                        addPeopleLink,
                        addSubaccountLink,
                        addViewGradesButton
                      );
                    }
                  }
                }
              }
            }
          });
          tableObserver.observe(loadedSearchTable, {
            childList: true,
            subtree: true,
          });
        }
      });
      observer.observe(document.body, { childList: true });
    } else {
      if (SKI_DEBUG_MODE) {
        console.log("Search results table found. Getting rows");
      }
      const tableRows = document.querySelectorAll(
        "div#content > div > table > tbody > tr"
      );
      for (let row of tableRows) {
        const courseNameLink = row.querySelector("td > a[href*='/courses/']");
        if (courseNameLink) {
          const canvasCourseCode = courseNameLink.href.split("/").pop();
          if (canvasCourseCode && !(canvasCourseCode in courses)) {
            if (window.location.href != currentUrl) {
              courses = await getCurrentCourses();
              currentUrl = window.location.href;
              if (!(canvasCourseCode in courses)) {
                const currentCourse = await getCourse(canvasCourseCode);
                courses[canvasCourseCode] = currentCourse;
              }
            } else {
              const currentCourse = await getCourse(canvasCourseCode);
              courses[canvasCourseCode] = currentCourse;
            }
          }
          if (SKI_DEBUG_MODE) {
            console.log("Courses potentially on page:");
            console.log(courses);
          }
          if (canvasCourseCode in courses) {
            const course = courses[canvasCourseCode];
            updateRow(
              row,
              course,
              addConcludedIndicator,
              addCourseCode,
              addPeopleLink,
              addSubaccountLink,
              addViewGradesButton
            );
          }
        }
      }

      if (SKI_DEBUG_MODE) {
        console.log(
          "Updated current table results. Watching for new table rows"
        );
      }
      const tableObserver = new MutationObserver(async (mutations) => {
        for (let mutationRecord of mutations) {
          let newNodes = mutationRecord.addedNodes;
          for (let newNode of newNodes) {
            if (newNode.nodeName == "TR") {
              const courseNameLink = newNode.querySelector(
                "td > a[href*='/courses/']"
              );
              if (courseNameLink) {
                const canvasCourseCode = courseNameLink.href.split("/").pop();
                if (canvasCourseCode && !(canvasCourseCode in courses)) {
                  if (window.location.href != currentUrl) {
                    courses = await getCurrentCourses();
                  } else {
                    const currentCourse = await getCourse(canvasCourseCode);
                    courses[canvasCourseCode] = currentCourse;
                  }
                }
                if (canvasCourseCode in courses) {
                  const course = courses[canvasCourseCode];
                  updateRow(
                    newNode,
                    course,
                    addConcludedIndicator,
                    addCourseCode,
                    addPeopleLink,
                    addSubaccountLink,
                    addViewGradesButton
                  );
                }
              }
            }
          }
        }
      });
      tableObserver.observe(searchTable, { childList: true, subtree: true });
    }
  }

  /*
    Canvas Expansion Pack: a Gradebook button beside the course's Statistics
    button, copied from it so it looks the same, with a hover/focus tip like
    Canvas's ("Gradebook for <course name>"): above the button, kept on screen. The copy drops the attributes
    that tie it to Canvas's own tooltip.
  */
  function addGradebookButton(actionsTd, course) {
    addGradebookTipStyles();
    const name = course["name"] || "course";
    const tipId = `ski-grades-tip-${course["id"]}`;
    const stats = actionsTd.querySelector("a[href$='/statistics']");
    let link;
    if (stats) {
      link = stats.cloneNode(true);
      for (const attr of ["aria-describedby", "data-popover-trigger", "data-position-target"]) {
        link.removeAttribute(attr);
      }
      const svg = link.querySelector("svg");
      if (svg) {
        const icon = document.createElement("i");
        icon.className = "icon-line icon-gradebook";
        icon.setAttribute("aria-hidden", "true");
        svg.replaceWith(icon);
      }
      const label = link.querySelector("[class*='screenReaderContent']");
      if (label) label.textContent = `Gradebook for ${name}`;
    } else {
      link = document.createElement("a");
      link.className = "Button Button--icon-action";
      link.innerHTML = '<i class="icon-line icon-gradebook" aria-hidden="true"></i>';
      link.setAttribute("aria-label", `Gradebook for ${name}`);
    }
    link.href = `/courses/${course["id"]}/gradebook`;
    link.target = "_blank";
    link.classList.add("ski-course-view-grades");
    link.setAttribute("aria-describedby", tipId);

    const tip = document.createElement("span");
    tip.id = tipId;
    tip.className = "ski-grades-tip";
    tip.setAttribute("role", "tooltip");
    tip.textContent = `Gradebook for ${name}`;

    const wrap = document.createElement("span");
    wrap.className = "ski-grades-tip-wrap";
    wrap.append(link, tip);
    const after = stats ? stats.closest("span[data-position]") || stats : null;
    if (after) after.after(wrap);
    else actionsTd.prepend(wrap);

    // Like Canvas's tips (measured on the account Courses page): 8px above
    // the button, its right edge on the button's right edge, the arrow 9px
    // in from that edge with its point touching the button. Kept inside the
    // page (not under the scrollbar); if it has to move left, the arrow
    // moves with the button.
    const show = () => {
      tip.classList.add("is-open");
      const box = link.getBoundingClientRect();
      const width = tip.offsetWidth;
      const pageWidth = document.documentElement.clientWidth || window.innerWidth;
      const left = Math.max(8, Math.min(box.right - width, pageWidth - width - 8));
      tip.style.left = `${left}px`;
      tip.style.top = `${box.top - 8 - tip.offsetHeight}px`;
      tip.style.setProperty("--ski-arrow-right", `${left + width - box.right + 9}px`);
    };
    const hide = () => tip.classList.remove("is-open");
    wrap.addEventListener("mouseenter", show);
    wrap.addEventListener("mouseleave", () => { if (!wrap.contains(document.activeElement)) hide(); });
    wrap.addEventListener("focusin", show);
    wrap.addEventListener("focusout", hide);
    wrap.addEventListener("keydown", e => { if (e.key === "Escape") hide(); });
  }

  function addGradebookTipStyles() {
    if (document.getElementById("ski-grades-tip-styles")) return;
    const style = document.createElement("style");
    style.id = "ski-grades-tip-styles";
    style.textContent = `
      .ski-grades-tip-wrap { position: relative; display: inline-block; }
      .ski-grades-tip-wrap .icon-gradebook { font-size: 1rem; line-height: 1; }
      .ski-grades-tip {
        display: none; position: fixed; z-index: 10000; box-sizing: border-box;
        background: #273540; color: #fff; padding: 12px;
        border: 1px solid #8D959F; border-radius: 4px;
        font: 400 14px/21px LatoWeb, "Lato Extended", Lato, "Helvetica Neue", Helvetica, Arial, sans-serif;
        white-space: nowrap; pointer-events: none;
      }
      .ski-grades-tip.is-open { display: block; }
      /* Arrow: a 9px triangle in the outline colour with an 8px one in the
         box colour on top, as Canvas draws it. */
      .ski-grades-tip::before, .ski-grades-tip::after {
        content: ""; position: absolute; width: 0; height: 0;
        border-style: solid; border-color: transparent; border-bottom-width: 0;
      }
      .ski-grades-tip::before {
        top: 100%; right: var(--ski-arrow-right, 9px);
        border-width: 9px; border-bottom-width: 0; border-top-color: #8D959F;
      }
      .ski-grades-tip::after {
        top: 100%; right: calc(var(--ski-arrow-right, 9px) + 1px);
        border-width: 8px; border-bottom-width: 0; border-top-color: #273540;
      }
    `;
    document.head.appendChild(style);
    // Scrolling the page or a list moves the button away from its tip.
    window.addEventListener("scroll", () => {
      for (const tip of document.querySelectorAll(".ski-grades-tip.is-open")) tip.classList.remove("is-open");
    }, { passive: true, capture: true });
  }

  async function updateRow(
    row,
    course,
    addConcludedIndicator,
    addCourseCode,
    addPeopleLink,
    addSubaccountLink,
    addViewGradesButton
  ) {
    if (SKI_DEBUG_MODE) {
      console.log("Updating row");
      console.log(course);
    }
    const courseNameLink = row.querySelector("td > a[href*='/courses/']");
    if (addConcludedIndicator) {
      if (course["concluded"]) {
        const concludedIcon = courseNameLink.querySelector(
          "i.ski-course-concluded"
        );
        if (!concludedIcon) {
          courseNameLink.insertAdjacentHTML(
            "afterbegin",
            `
            <i class="icon-line icon-lock ski-course-concluded" aria-hidden="true" title="This course is concluded"></i>
          `
          );
        }
      }
    }
    if (addCourseCode) {
      const courseCodeSpan = courseNameLink.parentElement.querySelector(
        "span.ski-course-code"
      );
      if (!courseCodeSpan) {
        const courseCode = course["course_code"];
        courseNameLink.insertAdjacentHTML(
          "afterend",
          `<br><span class="ski-course-code" style="font-style: italic;">${skiEscapeHtml(courseCode)}</span>`
        );
      }
    }
    if (addPeopleLink) {
      const peopleLink = row.querySelector("td a.ski-course-people");
      if (!peopleLink) {
        const numOfStudentsTd = row.querySelector("td:nth-last-child(2)");
        numOfStudentsTd.style.textAlign = "center";
        if (numOfStudentsTd) {
          if (!numOfStudentsTd.querySelector("a.ski-course-people")) {
            numOfStudentsTd.innerHTML = `<a href='/courses/${course["id"]}/users' target='_blank' title='View People in course' class="ski-course-people"'>${skiEscapeHtml(numOfStudentsTd.innerText)}</a>`;
          }
        }
      }
    }
    if (addViewGradesButton) {
      // Canvas Expansion Pack: the gradebook button goes with Canvas's own
      // course buttons (Add Users, Statistics, Settings) instead of under
      // the student count, and gets the same kind of hover tip.
      const actionsTd = row.querySelector("td:last-child");
      if (actionsTd && !actionsTd.querySelector("a.ski-course-view-grades")) {
        addGradebookButton(actionsTd, course);
      }
    }
    if (addSubaccountLink) {
      const subaccountLink = row.querySelector("td a.ski-course-subaccount");
      if (!subaccountLink) {
        const subaccountTd = row.querySelector("td:nth-last-child(3)");
        subaccountTd.style.textAlign = "center";
        if (subaccountTd) {
          subaccountTd.innerHTML = `<a href='/accounts/${course["account_id"]}?' target='_blank' title='Go to subaccount course search' class="ski-course-subaccount"'>${skiEscapeHtml(subaccountTd.innerText)}</a>`;
        }
      }
    }
  }
})();
