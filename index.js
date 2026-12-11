import './src/xbox-boot.js?v=2';

const projectsUrl = new URL('./pages/projects.html', import.meta.url);
const experienceUrl = new URL('./pages/experience.html', import.meta.url);
const requests = new Map();

function loadContent(name) {
    if (!requests.has(name)) {
        const url = new URL(`./src/${name}.json`, import.meta.url);

        requests.set(name, fetch(url, {
            cache: 'no-store'
        }).then(response => {
            if (!response.ok) {
                throw new Error(
                    `Could not load ${name} (${response.status}).`
                );
            }
            return response.json();
        }).catch(error => {
            requests.delete(name);
            throw error;
        }));
    }

    return requests.get(name);
}

function element(tag, text = '', className = '') {
    const node = document.createElement(tag);
    node.textContent = text;
    if (className) node.className = className;
    return node;
}

function link(text, url) {
    const node = element('a', text);
    node.href = url;
    return node;
}

function projectLink(project) {
    return link(project.title, new URL(`#${project.id}`, projectsUrl));
}

function projectImage(project) {
    const frame = element('div', '', 'project-thumb');
    const image = element('img');
    image.src = new URL(project.image.src, import.meta.url).href;
    image.alt = project.image.alt ?? `${project.title} thumbnail`;
    image.width = 72;
    image.height = 72;
    image.loading = 'lazy';
    image.decoding = 'async';
    frame.append(image);
    return frame;
}

function renderProject(project, featured = false) {
    const article = element('article', '', featured ? 'entry work-entry' : 'entry');
    const container = featured ? element('div') : element('div', '', 'project-copy');
    const heading = element(featured ? 'h3' : 'h2', featured ? '' : project.title);
    if (featured) {
        heading.append(projectLink(project));
        container.append(heading, element('p', project.summary ?? ''));
        if (project.stack?.length) container.append(element('p', project.stack.join(' · '), 'meta'));
        if (project.image) {
            article.classList.add('has-thumb');
            container.prepend(element('p', project.organization ?? '', 'meta'));
            article.append(projectImage(project), container);
        } else {
            article.append(element('p', project.organization ?? '', 'meta'), container);
        }
        return article;
    }
    article.id = project.id;
    article.append(container);
    if (project.image) {
        article.classList.add('project-entry');
        article.prepend(projectImage(project));
    }
    const metadata = [project.organization, ...(project.stack ?? [])].filter(Boolean);
    container.append(heading);
    if (metadata.length) container.append(element('p', metadata.join(' · '), 'meta'));
    if (project.summary) container.append(element('p', project.summary));
    if (project.bullets?.length) {
        const bullets = element('ul', '', 'details');
        bullets.append(...project.bullets.map(bullet => element('li', bullet)));
        container.append(bullets);
    } else if (project.description) {
        container.append(element('p', project.description));
    }
    if (project.links?.length) {
        const links = element('ul', '', 'inline-links');
        links.setAttribute('aria-label', `${project.title} links`);
        for (const { label, url } of project.links) {
            const item = element('li');
            item.append(link(label, url));
            links.append(item);
        }
        container.append(links);
    }
    return article;
}

function renderFeaturedRole(role) {
    const overrides = role.featured && typeof role.featured === 'object' ? role.featured : {};
    const article = element('article', '', 'entry work-entry');
    const details = element('div');
    const heading = element('h3');
    heading.append(link(overrides.title ?? role.title, new URL(`#${role.id}`, experienceUrl)));
    details.append(heading);
    const summary = overrides.summary ?? role.summary;
    if (summary) details.append(element('p', summary));
    const stack = overrides.stack ?? role.stack;
    if (stack?.length) details.append(element('p', stack.join(' · '), 'meta'));
    const organization = element('p', overrides.organization ?? role.organization, 'meta');
    if (role.image) {
        article.classList.add('has-thumb');
        details.prepend(organization);
        article.append(projectImage(role), details);
    } else {
        article.append(organization, details);
    }
    return article;
}

function renderResearch(project) {
    const { focus, question, approach, evaluation } = project.research;
    const article = element('article', '', 'entry');
    article.id = project.id;
    article.append(element('h2', focus), element('p', project.organization, 'meta'), element('p', question));
    const details = element('dl', '', 'research-details');
    details.append(element('dt', 'Approach'), element('dd', approach));
    details.append(element('dt', 'Evaluation'), element('dd', evaluation));
    article.append(details, projectLink(project));
    return article;
}

function renderRole(role, summary = false) {
    const article = element('article', '', 'entry');
    if (!summary) article.id = role.id;
    const heading = element('div', '', 'role-heading');
    const title = element(summary ? 'h3' : 'h2', summary ? '' : role.title);
    if (summary) title.append(link(role.title, new URL(`#${role.id}`, experienceUrl)));
    heading.append(title, element('p', role.dates, 'meta'));
    const organization = element('p', role.organizationUrl && !summary ? '' : role.organization, 'organization');
    if (role.organizationUrl && !summary) organization.append(link(role.organization, role.organizationUrl));
    if (role.location) organization.append(element('span', ` · ${role.location}`));
    const content = [heading, organization];
    if (!summary && role.bullets?.length) {
        const bullets = element('ul', '', 'details');
        bullets.append(...role.bullets.map(bullet => element('li', bullet)));
        content.push(bullets);
    }
    if (!summary && role.project) {
        const related = element('p', '', 'related-project');
        related.append(link('View related project', new URL(`#${role.project}`, projectsUrl)));
        content.push(related);
    }
    if (!summary && role.image) {
        article.classList.add('project-entry');
        const copy = element('div', '', 'project-copy');
        copy.append(...content);
        article.append(projectImage(role), copy);
    } else {
        article.append(...content);
    }
    return article;
}

function dashboardTile(title, description, url, accent) {
    const tile = link('', url);
    tile.className = `dash-tile tile-${accent}`;
    tile.append(element('strong', title), element('span', description));
    return tile;
}

const views = {
    projects: ['projects', records => records.map(project => renderProject(project))],
    featured: ['projects', records => records.filter(project => project.featured).map(project => renderProject(project, true))],
    // A featured object can still override the homepage title, organization, summary, or stack.
    'featured-experience': ['experience', records => records
        .filter(role => role.featured)
        .map(renderFeaturedRole)],
    research: ['projects', records => [
        ...records.filter(project => project.research).map(renderResearch),
        ...records.filter(project => !project.research).map(project => {
            const anchor = element('span', '', 'legacy-project-anchor');
            anchor.id = project.id;
            anchor.hidden = true;
            return anchor;
        })
    ]],
    experience: ['experience', records => records.map(role => renderRole(role))],
    upcoming: ['experience', records => records.filter(role => role.upcoming).map(role => renderRole(role, true))],
    'dashboard-featured': ['projects', records => records.filter(project => project.featured).map(project =>
        dashboardTile(project.title, project.summary, new URL(`#${project.id}`, projectsUrl), 'green'))],
    'dashboard-projects': ['projects', records => records.map(project =>
        dashboardTile(project.title, project.summary, new URL(`#${project.id}`, projectsUrl), 'green'))],
    'dashboard-demos': ['projects', records => records.flatMap(project => project.links
        .filter(item => item.label === 'Live demo')
        .map(item => dashboardTile(project.title, item.label, item.url, 'blue')))],
    'dashboard-experience': ['experience', records => records.map(role =>
        dashboardTile(role.organization, `${role.title} · ${role.dates}`, new URL(`#${role.id}`, experienceUrl), 'slate'))]
};

async function renderContent(container) {
    const [source, render] = views[container.dataset.content];
    container.setAttribute('aria-busy', 'true');
    try {
        const records = await loadContent(source);
        container.replaceChildren(...render(records));
    } catch (error) {
        console.error(error);
        container.replaceChildren(element('p', 'Portfolio data could not be loaded. Reload the page to try again.', 'content-error'));
    } finally {
        container.removeAttribute('aria-busy');
    }
}

await Promise.all([...document.querySelectorAll('[data-content]')].map(renderContent));

const target = document.getElementById(location.hash.slice(1));
if (target?.classList.contains('legacy-project-anchor')) {
    location.replace(new URL(location.hash, projectsUrl));
} else if (target?.classList.contains('entry')) {
    target.scrollIntoView();
}
