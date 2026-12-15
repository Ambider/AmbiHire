from app.modules.resume_parser.service import extract_profile_urls

sample_text = """
Priyanshu Singh
LinkedIn: https://www.linkedin.com/in/example-profile
GitHub: https://github.com/example-user
Portfolio: https://example.com
"""

result = extract_profile_urls(sample_text)

print(result)