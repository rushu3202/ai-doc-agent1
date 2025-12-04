# AI Document Agent - Design Guidelines

## Design Approach

**Selected Approach:** Design System (Productivity-Focused)  
**Primary Reference:** Linear + Notion hybrid approach  
**Rationale:** This is a utility-focused document processing application requiring clarity, efficiency, and professional polish. The interface prioritizes function over form while maintaining modern aesthetics.

## Core Design Principles

1. **Clarity First** - Every action and result should be immediately understandable
2. **Progressive Disclosure** - Show complexity only when needed
3. **Responsive Feedback** - Immediate visual confirmation for all user actions
4. **Information Hierarchy** - Clear visual separation between input, processing, and output zones

## Typography System

**Font Family:** Inter (primary), SF Pro Display (fallback)  
**Hierarchy:**
- Headings: 2xl to 4xl, font-semibold to font-bold
- Subheadings: xl, font-medium
- Body text: base, font-normal
- Captions/metadata: sm, font-normal
- Code/technical: JetBrains Mono, text-sm

## Layout & Spacing

**Spacing Primitives:** Use Tailwind units of 2, 4, 6, 8, 12, 16  
**Container Strategy:**
- Main content area: max-w-7xl mx-auto
- Sidebar: Fixed width 280px (w-70)
- Reading content: max-w-4xl for optimal readability

**Grid Structure:**
- Two-column layout: Sidebar (280px) + Main content area (flex-1)
- Main content uses single-column flow for document processing
- Output sections use full-width with internal padding (px-8 to px-12)

## Component Library

### 1. Upload Zone
- Large dropzone area (min-h-96) with dashed border
- Center-aligned upload icon and text
- File type indicators (PDF, DOCX, TXT icons)
- Drag-over state with visual feedback
- Accepted file list below with remove buttons

### 2. Document Display Area
- Clean reading pane with subtle border
- Preserved formatting (tables, headings, lists)
- Line-height: leading-relaxed for readability
- Scrollable container with max-height
- Filename header with metadata (file size, type, date)

### 3. Action Panel
- Horizontal button group for primary actions:
  - Summarize (with dropdown: Short/Medium/Long)
  - Rewrite (with dropdown: Professional/Simple/Formal/Casual)
  - Extract Key Points
  - Generate Report
  - Ask Question (opens Q&A input)
- Buttons: rounded-lg, px-6, py-3, font-medium
- Icon + text labels for clarity
- Disabled states during processing

### 4. Output Sections
Each function returns formatted content in dedicated sections:

**Section Container:**
- Border-top separator
- Padding: py-8 px-8
- Heading: text-2xl font-semibold mb-6
- Content area with appropriate formatting

**Summary Output:**
- Paragraph format with line spacing
- Word count indicator at bottom

**Key Points Output:**
- Bullet list with custom markers
- Each point: py-2, clean spacing
- Subtle indent for hierarchy

**Rewritten Version:**
- Side-by-side comparison option (original | rewritten)
- Clear labels for each version

**Report Output:**
- Professional document structure
- Numbered sections
- Export button (top-right)

**Q&A Interface:**
- Question input field (text-lg)
- Submit button
- Answer display in conversational format
- Follow-up question capability

### 5. Document History Sidebar
- Fixed left sidebar (w-70)
- List of recent documents:
  - Document icon + truncated filename
  - File type badge
  - Timestamp (text-xs)
  - Hover state for selection
- "Clear History" button at bottom
- Scrollable when list exceeds viewport

### 6. Loading States
- Skeleton loaders for document content
- Spinner + "Processing..." for AI operations
- Progress indicator for uploads
- Subtle pulse animation during processing

### 7. Status Indicators
- Success toast: "Document processed successfully"
- Error alerts: Inline with clear messaging
- File validation feedback
- Processing time estimates

## Navigation

**Top Bar:**
- App logo/title (left)
- Active document indicator (center)
- Settings/help icons (right)
- Height: h-16, border-bottom

## Responsive Behavior

**Desktop (default):** Two-column with sidebar  
**Tablet (md):** Collapsible sidebar, full-width content  
**Mobile (base):** Stack vertically, hamburger menu for history

## Interaction Patterns

**File Upload:**
1. Click to browse OR drag-and-drop
2. File validation with immediate feedback
3. Preview panel appears with document content
4. Action panel becomes active

**Processing Flow:**
1. User selects action from panel
2. Button shows loading state
3. Original content dims slightly
4. Result appears below in new section
5. Copy/export buttons appear with result

**Multi-Document:**
- Switch between documents via sidebar
- Each document maintains its own state
- Clear visual indication of active document

## Micro-interactions

- Smooth transitions between states (transition-all duration-200)
- Button hover: slight scale and shadow increase
- File item hover: subtle background change
- Accordion-style reveal for long outputs
- Smooth scroll to newly generated content

## Accessibility

- Proper ARIA labels for all interactive elements
- Keyboard navigation support (tab order, shortcuts)
- Focus states on all clickable elements (ring-2 ring-offset-2)
- High contrast text against backgrounds
- Screen reader announcements for AI processing states

## Images

**No hero image required** - This is a functional application, not a marketing page. Focus remains on the document processing interface and clear workspace.