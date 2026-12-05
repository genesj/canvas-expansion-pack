// Generated from vendor/Canvas-LMS-Mods/canvas-mods/courses/gradebook/speed_grader/feature-hyperlink-text-links-in-comments/hyperlink-text-links-in-comments.js by tools/sync-vendor.mjs. Do not edit;
// change patches/canvas-lms-mods/ or tools/vendor.config.mjs instead.
(() => {
  if (
    /^\/courses\/[0-9]+\/gradebook\/speed_grader\??[^\/]*\/?$/.test(
      window.location.pathname
    )
  ) {
    chrome.storage.local.get(
      {
        courseSpeedGraderCommentsWithHyperlinksEnabled: true,
      },
      function (items) {
        if (items.courseSpeedGraderCommentsWithHyperlinksEnabled) {
          watchForComments();
        }
      }
    );
  }

  function watchForComments() {
    const commentsDiv = document.getElementById("comments");
    if (!commentsDiv) {
      const observer = new MutationObserver(() => {
        const loadedCommentsDiv = document.getElementById("comments");
        if (loadedCommentsDiv) {
          observer.disconnect();
          const commentsObserver = new MutationObserver(() => {
            const comments = document.querySelectorAll(
              "div#comments div.comment span.comment:not(.ski-links-converted)"
            );
            for (let comment of comments) {
              updateLinksInComment(comment);
            }
          });
          commentsObserver.observe(loadedCommentsDiv, {
            childList: true,
            subtree: true,
          });
        }
      });
      observer.observe(document.body, { childList: true });
    } else {
      const comments = document.querySelectorAll(
        "div#comments div.comment span.comment:not(.ski-links-converted)"
      );
      for (let comment of comments) {
        updateLinksInComment(comment);
      }

      const commentsObserver = new MutationObserver(() => {
        const comments = document.querySelectorAll(
          "div#comments div.comment span.comment:not(.ski-links-converted)"
        );
        for (let comment of comments) {
          updateLinksInComment(comment);
        }
      });
      commentsObserver.observe(commentsDiv, {
        childList: true,
        subtree: true,
      });
    }
  }

  // Rebuilds the comment from its text with DOM nodes, so only web
  // addresses become links and anything else (including markup a commenter
  // typed) stays plain text, as Canvas shows it.
  function updateLinksInComment(comment) {
    const commentText = comment.innerText;
    const parts = [];
    commentText.split("\n").forEach((line, lineIndex) => {
      if (lineIndex > 0) {
        parts.push(document.createElement("br"));
      }
      line.split(" ").forEach((element, index) => {
        if (index > 0) {
          parts.push(" ");
        }
        if (element.startsWith("https://") || element.startsWith("http://")) {
          let linkText = element;
          let endCharacter = "";
          if (
            element.endsWith(".") ||
            element.endsWith(",") ||
            element.endsWith(";") ||
            element.endsWith(")")
          ) {
            linkText = element.substring(0, element.length - 1);
            endCharacter = element.substring(element.length - 1);
          }
          const link = document.createElement("a");
          link.href = linkText;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.textContent = linkText;
          parts.push(link);
          if (endCharacter) {
            parts.push(endCharacter);
          }
        } else if (element) {
          parts.push(element);
        }
      });
    });
    comment.replaceChildren(...parts);
    if (commentText.length > 0) {
      comment.classList.add("ski-links-converted");
    }
  }
})();
