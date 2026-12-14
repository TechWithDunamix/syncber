export interface CourseInfo {
  id: string;
  title: string;
  description: string;
  icon: string;
  price: number;
  pages: number;
}

export const COURSES: CourseInfo[] = [
  {
    id: "iam-pam-professional",
    title: "IAM & PAM Professional",
    description: "Identity and access management, privileged access management, authentication, authorization, governance, compliance, and enterprise deployment.",
    icon: "🔐",
    price: 49.99,
    pages: 80,
  },
  {
    id: "full-stack-development",
    title: "Full Stack Web Development",
    description: "Frontend frameworks, backend APIs, databases, deployment, Python, JavaScript, React, and Node.js.",
    icon: "💻",
    price: 49.99,
    pages: 70,
  },
  {
    id: "python-programming",
    title: "Python Programming",
    description: "Python fundamentals, OOP, standard library, testing, advanced topics, and capstone projects.",
    icon: "🐍",
    price: 49.99,
    pages: 60,
  },
  {
    id: "cloud-engineering",
    title: "Cloud Engineering",
    description: "AWS, Azure, and GCP architecture, infrastructure as code, serverless, containerization, and cloud security.",
    icon: "☁️",
    price: 49.99,
    pages: 80,
  },
  {
    id: "cybersecurity",
    title: "Cybersecurity",
    description: "Threat detection, incident response, vulnerability management, IAM, PAM, and security operations with hands-on labs.",
    icon: "🛡️",
    price: 49.99,
    pages: 99,
  },
  {
    id: "data-science-ml",
    title: "Data Science & ML",
    description: "Data analysis, machine learning, deep learning, and AI with hands-on projects and real-world datasets.",
    icon: "📊",
    price: 49.99,
    pages: 55,
  },
  {
    id: "devops-cicd",
    title: "DevOps & CI/CD",
    description: "CI/CD pipelines, Docker, Kubernetes, Terraform, Ansible, monitoring, and site reliability engineering.",
    icon: "⚙️",
    price: 49.99,
    pages: 55,
  },
  {
    id: "mobile-app-development",
    title: "Mobile App Development",
    description: "iOS and Android apps with Swift, Kotlin, React Native, Flutter, API integration, and app store deployment.",
    icon: "📱",
    price: 49.99,
    pages: 50,
  },
];

export function getCourseInfo(courseId: string): CourseInfo | undefined {
  return COURSES.find((c) => c.id === courseId);
}
