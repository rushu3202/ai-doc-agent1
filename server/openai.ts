import OpenAI from "openai";
import type { SummarizeLength, RewriteTone } from "@shared/schema";

// This is using Replit's AI Integrations service, which provides OpenAI-compatible API access without requiring your own API key.
const openai = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
});

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const MODEL = "gpt-5";

export async function summarizeDocument(
  content: string,
  length: SummarizeLength = "medium"
): Promise<string> {
  const lengthInstructions = {
    short: "Provide a very brief summary in 1-2 short paragraphs (50-100 words).",
    medium: "Provide a comprehensive summary in 3-4 paragraphs (150-250 words).",
    long: "Provide a detailed summary covering all major points (300-500 words).",
  };

  try {
    console.log(`[AI] Summarizing document (${length}) - content length: ${content.length} chars`);
    const response = await openai.chat.completions.create({
      model: MODEL,
      messages: [
        {
          role: "system",
          content: `You are a document summarization expert. Your task is to create clear, accurate summaries that capture the essential information from documents. ${lengthInstructions[length]}`,
        },
        {
          role: "user",
          content: `Please summarize the following document:\n\n${content}`,
        },
      ],
      max_completion_tokens: 1024,
    });

    const result = response.choices[0]?.message?.content;
    console.log(`[AI] Summary generated: ${result ? result.length : 0} chars`);
    return result || "Unable to generate summary.";
  } catch (error) {
    console.error("[AI] Error summarizing document:", error);
    throw error;
  }
}

export async function rewriteText(
  content: string,
  tone: RewriteTone = "professional"
): Promise<string> {
  const toneInstructions = {
    professional:
      "Rewrite in a professional, business-appropriate tone. Use formal language, avoid colloquialisms, and maintain clarity.",
    simple:
      "Rewrite in simple, easy-to-understand English. Use short sentences, common words, and avoid jargon. Aim for a 6th-grade reading level.",
    formal:
      "Rewrite in a highly formal, academic tone. Use sophisticated vocabulary, complex sentence structures, and maintain an authoritative voice.",
    casual:
      "Rewrite in a casual, conversational tone. Use friendly language, contractions, and a relaxed style while keeping the meaning clear.",
  };

  const response = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: "system",
        content: `You are an expert editor and writer. ${toneInstructions[tone]} Preserve all the key information and meaning from the original text.`,
      },
      {
        role: "user",
        content: `Please rewrite the following text:\n\n${content}`,
      },
    ],
    max_completion_tokens: 4096,
  });

  return response.choices[0]?.message?.content || "Unable to rewrite text.";
}

export async function extractKeyPoints(content: string): Promise<string> {
  const response = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: "system",
        content:
          "You are an expert at analyzing documents and extracting key information. Extract the main points, important facts, and key takeaways from documents. Format your response as a bulleted list with clear, concise points. Each point should be on its own line starting with a bullet point (-).",
      },
      {
        role: "user",
        content: `Please extract the key points from the following document:\n\n${content}`,
      },
    ],
    max_completion_tokens: 2048,
  });

  return response.choices[0]?.message?.content || "Unable to extract key points.";
}

export async function generateReport(
  content: string,
  title: string = "Document Report"
): Promise<string> {
  const response = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: "system",
        content: `You are a professional report writer. Create a well-structured, formal report based on the provided document content. The report should include:

1. Title (use the provided title)
2. Executive Summary
3. Key Findings
4. Detailed Analysis
5. Conclusions
6. Recommendations (if applicable)

Format the report professionally with clear section headings and numbered sections.`,
      },
      {
        role: "user",
        content: `Create a professional report titled "${title}" based on the following document:\n\n${content}`,
      },
    ],
    max_completion_tokens: 4096,
  });

  return response.choices[0]?.message?.content || "Unable to generate report.";
}

export async function answerQuestion(
  content: string,
  question: string
): Promise<string> {
  const response = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: "system",
        content:
          "You are a helpful assistant that answers questions based on document content. Only answer based on the information provided in the document. If the document doesn't contain enough information to answer the question, clearly state that. Be accurate, helpful, and cite specific parts of the document when relevant.",
      },
      {
        role: "user",
        content: `Based on the following document, please answer this question: "${question}"\n\nDocument:\n${content}`,
      },
    ],
    max_completion_tokens: 2048,
  });

  return response.choices[0]?.message?.content || "Unable to answer the question.";
}

export async function compareDocuments(
  content1: string,
  content2: string,
  filename1: string,
  filename2: string,
  comparisonType: "full" | "summary" | "key_differences" = "full"
): Promise<string> {
  const typeInstructions = {
    full: `Provide a comprehensive comparison including:
1. Overview of both documents
2. Similarities between the documents
3. Key differences in content, tone, and structure
4. Unique elements in each document
5. Summary of findings`,
    summary: `Provide a brief comparison summary (150-200 words) highlighting:
1. Main topic of each document
2. Primary similarities
3. Key differences`,
    key_differences: `Focus only on the differences between these documents:
1. List each significant difference
2. Explain how each document handles the topic differently
3. Note any contradictions or conflicting information`,
  };

  const response = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: "system",
        content: `You are a document comparison expert. Your task is to analyze and compare two documents, identifying similarities, differences, and key insights. ${typeInstructions[comparisonType]}`,
      },
      {
        role: "user",
        content: `Please compare the following two documents:

=== DOCUMENT 1: ${filename1} ===
${content1}

=== DOCUMENT 2: ${filename2} ===
${content2}`,
      },
    ],
    max_completion_tokens: 4096,
  });

  return response.choices[0]?.message?.content || "Unable to compare documents.";
}

export async function processWithTemplate(
  content: string,
  templateName: string,
  promptTemplate: string,
  sections: string[],
  customTitle?: string
): Promise<string> {
  const sectionsList = sections.map((s, i) => `${i + 1}. ${s}`).join("\n");
  
  const response = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: "system",
        content: `You are an expert document analyst specializing in generating structured reports using templates. 
        
You are using the "${templateName}" template${customTitle ? ` for a report titled "${customTitle}"` : ""}.

The output should be organized into these sections:
${sectionsList}

${promptTemplate}

Format your response with clear markdown headings (##) for each section. Be thorough but concise.`,
      },
      {
        role: "user",
        content: `Please analyze and process the following document using the template guidelines:\n\n${content}`,
      },
    ],
    max_completion_tokens: 4096,
  });

  return response.choices[0]?.message?.content || "Unable to process document with template.";
}
