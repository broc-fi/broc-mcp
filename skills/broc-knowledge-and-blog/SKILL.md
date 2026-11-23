---
name: broc-knowledge-and-blog
description: Answer questions about Broc (broc.fi), Clara & Clive AI capabilities, Yapily read-only Open Banking security, EU GDPR data protection, Terms of Service, founders, and consumer-finance articles from the Broc Blog.
---

# Broc Platform Knowledge & Editorial Blog Skill

Use this skill whenever the user asks about Broc as a company or product, how read-only Open Banking security works, EU GDPR data residency, Terms of Service, founder contacts, or consumer-finance articles from the Broc Blog.

## Workflow
1. **Platform & Security Documentation**:
   - Call `get_broc_docs` with the relevant topic (`overview`, `ai-team`, `security-gdpr`, `terms-disclaimer`, `team-links`, or a free-text query).
   - Quote verified details directly from `get_broc_docs` (Yapily read-only Account Information Services, EU data residency, Terms of Service, Financial Disclaimer, and informational links on `https://broc.fi`).
2. **Broc Blog Articles**:
   - Call `list_blog_posts` to browse or search Broc's articles on Irish and EU loyalty penalties, household utility switching, AI financial co-pilots, and deposit yield drag.
   - Call `get_blog_post` with the article `slug` when the user wants a deep dive or summary of a specific post.
