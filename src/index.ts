// Fetch Greenhouse jobs and render departments + job list into the careers section

interface Job {
  absolute_url?: string;
  title?: string;
  location?: { name?: string };
  department?: string | { name?: string };
  departments?: Array<string | { name?: string }>;
  content: string;
  [key: string]: unknown;
}

window.Webflow ||= [];
window.Webflow.push(() => {
  const company = 'submittable';
  const API_URL = `https://boards-api.greenhouse.io/v1/boards/${company}/jobs?content=true`;

  async function fetchAll() {
    try {
      const response = await fetch(API_URL);
      const data = await response.json();

      // Extract jobs array from response
      const jobs = data.jobs || [];

      renderJobsUI(jobs);
    } catch (err) {
      console.error('Failed to fetch Greenhouse jobs', err);
    }
  }

  function getDepartmentName(job: Job): string {
    // Extract department from the job object
    if (job.departments && job.departments.length > 0) {
      const dept = job.departments[0];
      return typeof dept === 'string' ? dept : dept.name || 'Unspecified';
    }
    if (job.department) {
      return typeof job.department === 'string'
        ? job.department
        : job.department.name || 'Unspecified';
    }
    return 'Unspecified';
  }

  function getLocationName(job: Job): string {
    if (!job || !job.location) return '';
    return job.location.name || '';
  }

  function getRoleSummary(html: string): string {
    if (!html) {
      console.error('No HTML content provided to getRoleSummary');
      return '';
    }

    const txt = document.createElement('textarea');
    txt.innerHTML = html;
    const decodedHtml = txt.value;

    const wrapper = document.createElement('div');
    wrapper.innerHTML = decodedHtml;

    let paragraph = wrapper.querySelector('.content-intro + p');
    console.log('Paragraph after .content-intro:', paragraph);

    if (!paragraph) {
      const intro = wrapper.querySelector('.content-intro');
      if (intro) {
        // Walk through siblings to find next <p>
        let sibling = intro.nextElementSibling;
        while (sibling && sibling.tagName !== 'P') {
          sibling = sibling.nextElementSibling;
        }
        paragraph = sibling as HTMLElement;
      }
    }

    if (!paragraph) {
      paragraph = wrapper.querySelector('p');
    }

    const text = paragraph?.textContent?.trim() || '';

    return text;
  }

  function getDescription(job: Job): string {
    // content.description often contains HTML when ?content=true
    const htmlContent = job.content;

    return getRoleSummary(htmlContent);
  }

  function getApplyLink(job: Job): string {
    return (
      job.absolute_url ||
      ((job as Record<string, unknown>).apply_url as string) ||
      ((job as Record<string, unknown>).url as string) ||
      '#'
    );
  }

  function renderJobsUI(jobs: Job[]) {
    const container = document.querySelector('.career-list_wrapper');
    if (!container) {
      // eslint-disable-next-line no-console
      console.warn('Careers container not found');
      return;
    }

    // Find the select element with dev-target="job-select"
    const select = container.querySelector('[dev-target="job-select"]') as HTMLSelectElement;
    if (!select) {
      // eslint-disable-next-line no-console
      console.warn('Job select not found');
      return;
    }

    // Find the template element
    const template = container.querySelector('[dev-target="job-template"]') as HTMLElement;
    if (!template) {
      // eslint-disable-next-line no-console
      console.warn('Job template not found');
      return;
    }

    // Find the selction
    const selectionTag = container.querySelector('[dev-target="selection-choice"]') as HTMLElement;
    if (!selectionTag) {
      // eslint-disable-next-line no-console
      console.warn('Selection choice not found');
      return;
    }

    // Get the parent wrapper where we'll append cloned jobs
    const jobListParent = template.closest('.job-list') as HTMLElement | null;
    if (!jobListParent) {
      // eslint-disable-next-line no-console
      console.warn('Job list parent not found');
      return;
    }

    // Hide the template
    template.style.display = 'none';

    // Build department list
    const deptSet = new Set<string>();
    jobs.forEach((j) => deptSet.add(getDepartmentName(j)));

    const departments = Array.from(deptSet).sort();

    // Clear existing options except "All Jobs"
    select.innerHTML = '<option value="all">All Jobs</option>';
    selectionTag.textContent = 'All Jobs';

    // Add department options
    departments.forEach((d) => {
      const o = document.createElement('option');
      o.value = d;
      o.textContent = d;
      select.appendChild(o);
    });

    function renderList(filterDept?: string) {
      if (!jobListParent) return;

      // Remove all cloned jobs (keep only the template)
      const existingJobs = jobListParent.querySelectorAll('[dev-target="job-template"]');
      existingJobs.forEach((job, index) => {
        if (index > 0) job.remove(); // Keep first one (template)
      });

      const filtered =
        filterDept && filterDept !== 'all'
          ? jobs.filter((j) => getDepartmentName(j) === filterDept)
          : jobs;

      filtered.forEach((job) => {
        const title = (job.title || (job as Record<string, unknown>).name || 'Job') as string;
        const loc = getLocationName(job);
        const desc = getDescription(job);
        const apply = getApplyLink(job);

        // Clone the template
        const jobCard = template.cloneNode(true) as HTMLElement;
        jobCard.style.display = ''; // Show the clone

        // Update the cloned elements
        const roleEl = jobCard.querySelector('[dev-target="job-role"]');
        if (roleEl) roleEl.textContent = title;

        const locationEl = jobCard.querySelector('[dev-target="location"]');
        if (locationEl) locationEl.textContent = loc;

        const descEl = jobCard.querySelector('[dev-target="job-description"]');
        if (descEl) descEl.textContent = desc;

        const applyEl = jobCard.querySelector('[dev-target="apply-now"]') as HTMLAnchorElement;
        if (applyEl) applyEl.href = apply;

        // Append to parent
        jobListParent.appendChild(jobCard);
      });
    }

    // Initial render
    renderList();

    // Filter on select change
    select.addEventListener('change', () => {
      const val = select.value;
      selectionTag.textContent = val === 'all' ? 'All Jobs' : val;
      if (!val) renderList();
      else renderList(val);
    });
  }

  // Start fetching
  fetchAll();
});
