import os
import sys
import openpyxl

def parse_report(filepath):
    if not os.path.exists(filepath):
        print(f"⚠️ Warning: File not found at {filepath}")
        return {}, []
    
    try:
        wb = openpyxl.load_workbook(filepath, data_only=True)
        
        # Parse Summary
        ws_summary = wb['Summary']
        rows = list(ws_summary.values)
        headers = [str(h) for h in rows[0]]
        data = rows[1]
        summary_dict = dict(zip(headers, data))
        
        # Parse Test Details
        ws_details = wb['Test Details']
        detail_rows = list(ws_details.values)
        detail_headers = [str(h) for h in detail_rows[0]]
        details = []
        for r in detail_rows[1:]:
            if r and r[0] is not None:
                details.append(dict(zip(detail_headers, r)))
            
        return summary_dict, details
    except Exception as e:
        print(f"❌ Error parsing {filepath}: {e}")
        return {}, []

def main():
    # Configure UTF-8 stdout if possible to prevent Windows encoding crashes when printing emojis
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8', errors='replace')

    tests_dir = os.path.dirname(os.path.abspath(__file__))
    root_dir = os.path.dirname(tests_dir)
    
    # Paths to Excel reports
    web_path = os.path.join(root_dir, "frontend", "tests", "reports", "E2E_Test_Report_Glowtics_2026-06-11T07-22-21.xlsx")
    mobile_path = os.path.join(root_dir, "mobile-app", "tests", "reports", "E2E_Test_Report_Glowtics_Appium_2026-06-12T06-26-23.xlsx")
    sec_path = os.path.join(root_dir, "mobile-app", "tests", "reports", "Vulnerability_Test_Report_Glowtics_2026-06-12T05-45-33.xlsx")
    
    # Parse each report
    web_summary, web_details = parse_report(web_path)
    mobile_summary, mobile_details = parse_report(mobile_path)
    sec_summary, sec_details = parse_report(sec_path)
    
    markdown_output = []
    markdown_output.append("# 🧪 Glowtics Unified Test Verification Dashboard")
    markdown_output.append("This dashboard presents the consolidated test results verified from the completed test execution reports for the Website, Mobile App, and Backend.\n")
    
    # 1. Website E2E Test Suite Summary
    markdown_output.append("## 🌐 Website E2E Test Suite Summary (frontend)")
    if web_summary:
        markdown_output.append("| Metric | Value |")
        markdown_output.append("|---|---|")
        markdown_output.append(f"| **Test Suite** | {web_summary.get('Test Suite', 'Website E2E')} |")
        markdown_output.append(f"| **Total Test Cases** | {web_summary.get('Total Tests', 0)} |")
        markdown_output.append(f"| **Passed** | ✅ {web_summary.get('Passed', 0)} |")
        markdown_output.append(f"| **Failed** | ❌ {web_summary.get('Failed', 0)} |")
        markdown_output.append(f"| **Pass Rate** | **{web_summary.get('Pass Rate %', 0)}%** |")
        markdown_output.append(f"| **Duration** | {web_summary.get('Duration (sec)', 0)} sec |")
        markdown_output.append(f"| **Timestamp** | {web_summary.get('End Time', 'N/A')} |")
    else:
        markdown_output.append("⚠️ Website test report summary could not be loaded.\n")
    markdown_output.append("\n")
    
    # 2. Mobile E2E Test Suite Summary
    markdown_output.append("## 📱 Mobile E2E Test Suite Summary (mobile-app Appium)")
    if mobile_summary:
        markdown_output.append("| Metric | Value |")
        markdown_output.append("|---|---|")
        markdown_output.append(f"| **Test Suite** | {mobile_summary.get('Test Suite', 'Mobile E2E')} |")
        markdown_output.append(f"| **Total Test Cases** | {mobile_summary.get('Total Tests', 0)} |")
        markdown_output.append(f"| **Passed** | ✅ {mobile_summary.get('Passed', 0)} |")
        markdown_output.append(f"| **Failed** | ❌ {mobile_summary.get('Failed', 0)} |")
        markdown_output.append(f"| **Pass Rate** | **{mobile_summary.get('Pass Rate %', 0)}%** |")
        markdown_output.append(f"| **Duration** | {mobile_summary.get('Duration (sec)', 0)} sec |")
        markdown_output.append(f"| **Timestamp** | {mobile_summary.get('End Time', 'N/A')} |")
    else:
        markdown_output.append("⚠️ Mobile test report summary could not be loaded.\n")
    markdown_output.append("\n")
    
    # 3. Backend Security Verification Summary
    markdown_output.append("## 🛡️ Backend Security Verification Summary (backend)")
    if sec_summary:
        markdown_output.append("| Metric | Value |")
        markdown_output.append("|---|---|")
        markdown_output.append(f"| **Test Suite** | {sec_summary.get('Test Suite', 'Security Audit')} |")
        markdown_output.append(f"| **Total Test Cases** | {sec_summary.get('Total Tests', 0)} |")
        markdown_output.append(f"| **Passed** | ✅ {sec_summary.get('Passed', 0)} |")
        markdown_output.append(f"| **Failed** | ❌ {sec_summary.get('Failed', 0)} |")
        markdown_output.append(f"| **Pass Rate** | **{sec_summary.get('Pass Rate %', 0)}%** |")
        markdown_output.append(f"| **Risk Rating** | 🏷️ **{sec_summary.get('Risk Rating', 'N/A')}** |")
        markdown_output.append(f"| **Scope** | `{sec_summary.get('Scope', 'N/A')}` |")
        markdown_output.append(f"| **Timestamp (Audit Date)** | {sec_summary.get('Audit Date', 'N/A')} |")
    else:
        markdown_output.append("⚠️ Backend security report summary could not be loaded.\n")
    markdown_output.append("\n")
    
    # Expandable details for Website test cases
    markdown_output.append("### 🌐 Website Test Cases Detail Breakdowns")
    if web_details:
        markdown_output.append(f"<details><summary>Click to view all Website Test Cases ({len(web_details)} tests)</summary>\n")
        markdown_output.append("| No. | Category | Test Name | Status |")
        markdown_output.append("|---|---|---|---|")
        for r in web_details:
            status_emoji = "✅ PASSED" if str(r.get("Status")).upper() == "PASSED" else "❌ FAILED"
            markdown_output.append(f"| {r.get('No.')} | {r.get('Category')} | `{r.get('Test Name')}` | {status_emoji} |")
        markdown_output.append("\n</details>\n")
    else:
        markdown_output.append("⚠️ No Website test details found.\n")
    markdown_output.append("\n")

    # Expandable details for Mobile test cases
    markdown_output.append("### 📱 Mobile Test Cases Detail Breakdowns")
    if mobile_details:
        markdown_output.append(f"<details><summary>Click to view all Mobile Test Cases ({len(mobile_details)} tests)</summary>\n")
        markdown_output.append("| No. | Category | Test Name | Status |")
        markdown_output.append("|---|---|---|---|")
        for r in mobile_details:
            status_emoji = "✅ PASSED" if str(r.get("Status")).upper() == "PASSED" else "❌ FAILED"
            markdown_output.append(f"| {r.get('No.')} | {r.get('Category')} | `{r.get('Test Name')}` | {status_emoji} |")
        markdown_output.append("\n</details>\n")
    else:
        markdown_output.append("⚠️ No Mobile test details found.\n")
    markdown_output.append("\n")

    # Expandable details for Security test cases
    markdown_output.append("### 🛡️ Backend Security Test Cases Detail Breakdowns")
    if sec_details:
        markdown_output.append(f"<details><summary>Click to view all Security Test Cases ({len(sec_details)} tests)</summary>\n")
        markdown_output.append("| No. | Category | Test Name | Status |")
        markdown_output.append("|---|---|---|---|")
        for r in sec_details:
            status_emoji = "✅ PASSED" if str(r.get("Status")).upper() == "PASSED" else "❌ FAILED"
            markdown_output.append(f"| {r.get('No.')} | {r.get('Category')} | `{r.get('Test Name')}` | {status_emoji} |")
        markdown_output.append("\n</details>\n")
    else:
        markdown_output.append("⚠️ No Backend Security test details found.\n")
    markdown_output.append("\n")
    
    markdown_output.append("## 📦 Downloadable Test Report Artifacts")
    markdown_output.append("The full Excel spreadsheets (`.xlsx`) containing detailed worksheets (passed tests, failed tests, execution logs, and tracebacks) are uploaded as artifacts for this workflow run and can be downloaded from the **Artifacts** section at the top of the page.")
    
    full_markdown = "\n".join(markdown_output)
    
    # Save markdown summary locally as test-summary.md in the root of the project
    local_summary_path = os.path.join(root_dir, "test-summary.md")
    try:
        with open(local_summary_path, "w", encoding="utf-8") as f:
            f.write(full_markdown)
        print(f"Successfully wrote local summary report to: {local_summary_path}")
    except Exception as e:
        print(f"❌ Error writing local summary report: {e}")
    
    # Write to GITHUB_STEP_SUMMARY
    summary_file = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary_file:
        try:
            with open(summary_file, "w", encoding="utf-8") as f:
                f.write(full_markdown)
            print("Successfully published test results to GitHub Step Summary!")
        except Exception as e:
            print(f"❌ Error writing to GITHUB_STEP_SUMMARY: {e}")
    else:
        print("\n=== GITHUB_STEP_SUMMARY Content (Simulated) ===\n")
        print(full_markdown)
        print("\n===============================================\n")

if __name__ == "__main__":
    main()
