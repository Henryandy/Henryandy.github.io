export const domains = {
  autonomous: ["Autonomous & Distributed Computing", "Offline-first computing, edge infrastructure and systems that can keep operating with limited connectivity.", "fa-network-wired"],
  sovereignty: ["Digital Sovereignty & Private AI", "Locally hosted AI, secure data processing and practical control over digital assets.", "fa-server"],
  infrastructure: ["Cyber-Physical Infrastructure", "Industrial IoT, digital twins, automation and the security of connected physical systems.", "fa-cogs"],
  energy: ["Intelligent Energy & Environmental Systems", "Smart energy monitoring, distributed infrastructure, sensors and resource optimisation.", "fa-leaf"],
  economies: ["Emerging Technologies for Developing Economies", "Useful applications of emerging technology that address connectivity, access and infrastructure constraints across Africa and elsewhere.", "fa-globe-africa"],
  "project-management": ["Project Management", "Project planning, governance, stakeholder engagement, delivery assurance and how teams measure outcomes.", "fa-tasks"],
  assurance: ["Secure Technology Project Implementation", "Cybersecurity governance, technology assurance and risk management throughout project delivery.", "fa-shield-alt"],
  applied: ["Experimental Prototypes & Applied Research", "Experiments, proofs of concept, demonstrations and early product ideas.", "fa-flask"]
};

export const kinds = {
  publication: ["Research Publications", "Academic papers, white papers and independent technical publications."],
  note: ["Research Notes & Insights", "Observations, industry analysis and research notes."],
  experiment: ["Experiments & Prototypes", "Lab notes, demonstrations and proof-of-concept systems."],
  project: ["Research Projects", "Research initiatives with their objectives, methods and milestones."],
  resource: ["Research Resources", "Technical frameworks, references, learning materials and research tools."]
};

export const statuses = ["Concept", "Under Investigation", "In Development", "Prototype", "Testing", "Completed", "Published"];
export const sections = {
  objective: "Objective", problem: "Problem Statement", methodology: "Methodology", body: "Research Notes",
  findings: "Findings and Observations", limitations: "Challenges and Limitations", nextSteps: "Next Steps"
};

export function readingMinutes(entry) {
  const count = Object.keys(sections).flatMap(key => (entry[key] || "").split(/\s+/).filter(Boolean)).length;
  return count >= 100 ? Math.ceil(count / 220) : 0;
}
