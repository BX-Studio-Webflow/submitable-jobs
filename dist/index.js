"use strict";
(() => {
  // bin/live-reload.js
  new EventSource(`${"http://localhost:3000"}/esbuild`).addEventListener("change", () => location.reload());

  // src/index.ts
  window.Webflow ||= [];
  window.Webflow.push(() => {
    const company = "submittable";
    const API_URL = `https://boards-api.greenhouse.io/v1/boards/${company}/jobs?content=true`;
    async function fetchAll() {
      try {
        const response = await fetch(API_URL);
        const data = await response.json();
        const jobs = data.jobs || [];
        renderJobsUI(jobs);
      } catch (err) {
        console.error("Failed to fetch Greenhouse jobs", err);
      }
    }
    function getDepartmentName(job) {
      if (job.departments && job.departments.length > 0) {
        const dept = job.departments[0];
        return typeof dept === "string" ? dept : dept.name || "Unspecified";
      }
      if (job.department) {
        return typeof job.department === "string" ? job.department : job.department.name || "Unspecified";
      }
      return "Unspecified";
    }
    function getLocationName(job) {
      if (!job || !job.location) return "";
      return job.location.name || "";
    }
    function getRoleSummary(html) {
      if (!html) {
        console.error("No HTML content provided to getRoleSummary");
        return "";
      }
      const txt = document.createElement("textarea");
      txt.innerHTML = html;
      const decodedHtml = txt.value;
      const wrapper = document.createElement("div");
      wrapper.innerHTML = decodedHtml;
      let paragraph = wrapper.querySelector(".content-intro + p");
      console.log("Paragraph after .content-intro:", paragraph);
      if (!paragraph) {
        const intro = wrapper.querySelector(".content-intro");
        if (intro) {
          let sibling = intro.nextElementSibling;
          while (sibling && sibling.tagName !== "P") {
            sibling = sibling.nextElementSibling;
          }
          paragraph = sibling;
        }
      }
      if (!paragraph) {
        paragraph = wrapper.querySelector("p");
      }
      const text = paragraph?.textContent?.trim() || "";
      return text;
    }
    function getDescription(job) {
      const htmlContent = job.content;
      return getRoleSummary(htmlContent);
    }
    function getApplyLink(job) {
      return job.absolute_url || job.apply_url || job.url || "#";
    }
    function renderJobsUI(jobs) {
      const container = document.querySelector(".career-list_wrapper");
      if (!container) {
        console.warn("Careers container not found");
        return;
      }
      const select = container.querySelector('[dev-target="job-select"]');
      if (!select) {
        console.warn("Job select not found");
        return;
      }
      const template = container.querySelector('[dev-target="job-template"]');
      if (!template) {
        console.warn("Job template not found");
        return;
      }
      const selectionTag = container.querySelector('[dev-target="selection-choice"]');
      if (!selectionTag) {
        console.warn("Selection choice not found");
        return;
      }
      const jobListParent = template.closest(".job-list");
      if (!jobListParent) {
        console.warn("Job list parent not found");
        return;
      }
      template.style.display = "none";
      const deptSet = /* @__PURE__ */ new Set();
      jobs.forEach((j) => deptSet.add(getDepartmentName(j)));
      const departments = Array.from(deptSet).sort();
      select.innerHTML = '<option value="all">All Jobs</option>';
      selectionTag.textContent = "All Jobs";
      departments.forEach((d) => {
        const o = document.createElement("option");
        o.value = d;
        o.textContent = d;
        select.appendChild(o);
      });
      function renderList(filterDept) {
        if (!jobListParent) return;
        const existingJobs = jobListParent.querySelectorAll('[dev-target="job-template"]');
        existingJobs.forEach((job, index) => {
          if (index > 0) job.remove();
        });
        const filtered = filterDept && filterDept !== "all" ? jobs.filter((j) => getDepartmentName(j) === filterDept) : jobs;
        filtered.forEach((job) => {
          const title = job.title || job.name || "Job";
          const loc = getLocationName(job);
          const desc = getDescription(job);
          const apply = getApplyLink(job);
          const jobCard = template.cloneNode(true);
          jobCard.style.display = "";
          const roleEl = jobCard.querySelector('[dev-target="job-role"]');
          if (roleEl) roleEl.textContent = title;
          const locationEl = jobCard.querySelector('[dev-target="location"]');
          if (locationEl) locationEl.textContent = loc;
          const descEl = jobCard.querySelector('[dev-target="job-description"]');
          if (descEl) descEl.textContent = desc;
          const applyEl = jobCard.querySelector('[dev-target="apply-now"]');
          if (applyEl) applyEl.href = apply;
          jobListParent.appendChild(jobCard);
        });
      }
      renderList();
      select.addEventListener("change", () => {
        const val = select.value;
        selectionTag.textContent = val === "all" ? "All Jobs" : val;
        if (!val) renderList();
        else renderList(val);
      });
    }
    fetchAll();
  });
})();
//# sourceMappingURL=index.js.map
