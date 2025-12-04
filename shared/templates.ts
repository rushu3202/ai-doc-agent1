import type { DocumentTemplate } from "./schema";

export const documentTemplates: DocumentTemplate[] = [
  {
    id: "hr-performance-review",
    name: "Performance Review",
    description: "Generate a structured employee performance review based on the document content",
    category: "hr",
    sections: ["Overview", "Key Achievements", "Areas for Improvement", "Goals & Recommendations"],
    promptTemplate: `Based on the following document content, generate a comprehensive employee performance review with these sections:

1. **Overview**: Summarize the overall performance and context
2. **Key Achievements**: List specific accomplishments and successes mentioned
3. **Areas for Improvement**: Identify areas that need development
4. **Goals & Recommendations**: Suggest actionable next steps and goals

Format the output professionally with clear headings and bullet points where appropriate.`,
    icon: "Users",
  },
  {
    id: "hr-team-summary",
    name: "Team Summary Report",
    description: "Create a team overview and summary from HR documents",
    category: "hr",
    sections: ["Team Overview", "Key Metrics", "Highlights", "Action Items"],
    promptTemplate: `Based on the following document content, generate a team summary report with these sections:

1. **Team Overview**: Describe the team composition and structure
2. **Key Metrics**: Extract and present relevant metrics and data
3. **Highlights**: Note important achievements and milestones
4. **Action Items**: List recommended next steps

Use professional HR language and maintain objectivity throughout.`,
    icon: "Users",
  },
  {
    id: "business-executive-summary",
    name: "Executive Summary",
    description: "Create a concise executive summary for leadership review",
    category: "business",
    sections: ["Executive Overview", "Key Findings", "Strategic Implications", "Recommendations"],
    promptTemplate: `Based on the following document content, generate an executive summary suitable for C-level leadership:

1. **Executive Overview**: Brief high-level summary (2-3 sentences)
2. **Key Findings**: Most important insights and data points
3. **Strategic Implications**: Business impact and considerations
4. **Recommendations**: Actionable recommendations with priorities

Keep language concise, professional, and focused on business value. Avoid technical jargon.`,
    icon: "Briefcase",
  },
  {
    id: "business-market-analysis",
    name: "Market Analysis Report",
    description: "Generate a market analysis report from business documents",
    category: "business",
    sections: ["Market Overview", "Competitive Landscape", "Opportunities", "Risks & Challenges"],
    promptTemplate: `Based on the following document content, generate a market analysis report:

1. **Market Overview**: Summarize the market context and trends
2. **Competitive Landscape**: Identify competitors and positioning
3. **Opportunities**: Highlight growth opportunities and potential
4. **Risks & Challenges**: Note potential threats and challenges

Use data-driven language and include specific numbers where available.`,
    icon: "TrendingUp",
  },
  {
    id: "business-financial-summary",
    name: "Financial Summary",
    description: "Create a financial summary report from financial documents",
    category: "business",
    sections: ["Financial Overview", "Key Metrics", "Trends", "Outlook"],
    promptTemplate: `Based on the following document content, generate a financial summary:

1. **Financial Overview**: High-level financial position summary
2. **Key Metrics**: Important financial figures and ratios
3. **Trends**: Notable trends and patterns
4. **Outlook**: Forward-looking statements and projections

Maintain accuracy with numbers and use standard financial terminology.`,
    icon: "DollarSign",
  },
  {
    id: "technical-code-review",
    name: "Code Review Summary",
    description: "Generate a code review summary from technical documentation",
    category: "technical",
    sections: ["Overview", "Code Quality", "Issues Found", "Recommendations"],
    promptTemplate: `Based on the following document content, generate a code review summary:

1. **Overview**: Summarize what the code/system does
2. **Code Quality**: Assess quality, maintainability, and best practices
3. **Issues Found**: List bugs, security concerns, or problems
4. **Recommendations**: Suggest improvements and fixes

Use technical language appropriate for developers.`,
    icon: "Code",
  },
  {
    id: "technical-api-docs",
    name: "API Documentation",
    description: "Generate API documentation from technical specifications",
    category: "technical",
    sections: ["API Overview", "Endpoints", "Data Models", "Usage Examples"],
    promptTemplate: `Based on the following document content, generate API documentation:

1. **API Overview**: Describe the API purpose and capabilities
2. **Endpoints**: List available endpoints with methods and parameters
3. **Data Models**: Define request/response data structures
4. **Usage Examples**: Provide example API calls and responses

Format for developer consumption with clear code blocks.`,
    icon: "FileCode",
  },
  {
    id: "technical-system-docs",
    name: "System Documentation",
    description: "Create system architecture documentation",
    category: "technical",
    sections: ["System Overview", "Architecture", "Components", "Dependencies"],
    promptTemplate: `Based on the following document content, generate system documentation:

1. **System Overview**: Describe the system purpose and scope
2. **Architecture**: Explain the high-level architecture
3. **Components**: Detail major components and their roles
4. **Dependencies**: List external dependencies and integrations

Use clear technical language with diagrams described textually.`,
    icon: "Server",
  },
  {
    id: "legal-contract-summary",
    name: "Contract Summary",
    description: "Summarize key terms and obligations from contracts",
    category: "legal",
    sections: ["Contract Overview", "Key Terms", "Obligations", "Important Dates"],
    promptTemplate: `Based on the following document content, generate a contract summary:

1. **Contract Overview**: Parties involved and contract purpose
2. **Key Terms**: Important clauses and conditions
3. **Obligations**: Duties and responsibilities of each party
4. **Important Dates**: Deadlines, renewal dates, and milestones

Note: This is a summary for informational purposes only, not legal advice.`,
    icon: "FileText",
  },
  {
    id: "legal-compliance-checklist",
    name: "Compliance Checklist",
    description: "Generate a compliance checklist from regulatory documents",
    category: "legal",
    sections: ["Compliance Overview", "Requirements", "Current Status", "Action Items"],
    promptTemplate: `Based on the following document content, generate a compliance checklist:

1. **Compliance Overview**: Regulatory context and scope
2. **Requirements**: List specific compliance requirements
3. **Current Status**: Assessment of current compliance state
4. **Action Items**: Steps needed to achieve/maintain compliance

Format as a clear checklist with actionable items.`,
    icon: "ClipboardCheck",
  },
  {
    id: "academic-research-summary",
    name: "Research Summary",
    description: "Summarize academic research papers and studies",
    category: "academic",
    sections: ["Abstract", "Methodology", "Key Findings", "Conclusions"],
    promptTemplate: `Based on the following document content, generate a research summary:

1. **Abstract**: Brief overview of the research
2. **Methodology**: Research methods and approach used
3. **Key Findings**: Main results and discoveries
4. **Conclusions**: Implications and significance

Use academic language and cite specific findings.`,
    icon: "GraduationCap",
  },
  {
    id: "academic-literature-review",
    name: "Literature Review",
    description: "Create a literature review from academic sources",
    category: "academic",
    sections: ["Overview", "Key Themes", "Gaps in Research", "Synthesis"],
    promptTemplate: `Based on the following document content, generate a literature review:

1. **Overview**: Introduction to the topic and scope
2. **Key Themes**: Major themes and findings from the literature
3. **Gaps in Research**: Identify areas needing further study
4. **Synthesis**: Integrate findings and draw conclusions

Maintain academic rigor and objectivity.`,
    icon: "BookOpen",
  },
];

export const getTemplatesByCategory = (category: string): DocumentTemplate[] => {
  return documentTemplates.filter(t => t.category === category);
};

export const getTemplateById = (id: string): DocumentTemplate | undefined => {
  return documentTemplates.find(t => t.id === id);
};

export const templateCategories = [
  { id: "hr", name: "Human Resources", icon: "Users" },
  { id: "business", name: "Business", icon: "Briefcase" },
  { id: "technical", name: "Technical", icon: "Code" },
  { id: "legal", name: "Legal", icon: "Scale" },
  { id: "academic", name: "Academic", icon: "GraduationCap" },
] as const;
