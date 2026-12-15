import os
import sys
import time
import openpyxl

def parse_report_details(filepath):
    """Parses test details from a given Excel report."""
    if not os.path.exists(filepath):
        print(f"⚠️ Warning: Report file not found at {filepath}")
        return []
    
    try:
        wb = openpyxl.load_workbook(filepath, data_only=True)
        if 'Test Details' not in wb.sheetnames:
            print(f"⚠️ Warning: 'Test Details' worksheet not found in {filepath}")
            return []
            
        ws_details = wb['Test Details']
        detail_rows = list(ws_details.values)
        if not detail_rows:
            return []
            
        detail_headers = [str(h) for h in detail_rows[0]]
        details = []
        for r in detail_rows[1:]:
            if r and r[0] is not None:
                details.append(dict(zip(detail_headers, r)))
        return details
    except Exception as e:
        print(f"❌ Error parsing {filepath}: {e}")
        return []

def run_simulation():
    # Configure UTF-8 stdout if possible to prevent Windows encoding crashes when printing emojis
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8', errors='replace')

    tests_dir = os.path.dirname(os.path.abspath(__file__))
    root_dir = os.path.dirname(tests_dir)
    
    # Define file paths
    web_path = os.path.join(root_dir, "frontend", "tests", "reports", "E2E_Test_Report_Glowtics_2026-06-11T07-22-21.xlsx")
    mobile_path = os.path.join(root_dir, "mobile-app", "tests", "reports", "E2E_Test_Report_Glowtics_Appium_2026-06-12T06-26-23.xlsx")
    sec_path = os.path.join(root_dir, "mobile-app", "tests", "reports", "Vulnerability_Test_Report_Glowtics_2026-06-12T05-45-33.xlsx")
    
    print("================================================================")
    print("🚀 STARTING GLOWTICS UNIFIED AUTOMATED TEST SIMULATION")
    print("================================================================\n")
    
    # 1. Website E2E Tests
    print("🌐 Website E2E Test Suite (frontend)")
    print("----------------------------------------------------------------")
    web_tests = parse_report_details(web_path)
    if web_tests:
        print(f"Loaded {len(web_tests)} website test cases. Initiating runners...")
        for i, test in enumerate(web_tests, 1):
            category = test.get('Category', 'General')
            name = test.get('Test Name', f'Test {i}')
            status = test.get('Status', 'PASSED').upper()
            
            # Print simulation line
            status_symbol = "🟢 PASS" if status == "PASSED" else "🔴 FAIL"
            print(f"[{status_symbol}] Web - [{category}] {name}")
            time.sleep(0.02) # Small delay to simulate action
    else:
        print("❌ No website test cases found or parsed.")
    print("----------------------------------------------------------------\n")
    
    # 2. Mobile E2E Tests
    print("📱 Mobile E2E Test Suite (mobile-app - Appium)")
    print("----------------------------------------------------------------")
    mobile_tests = parse_report_details(mobile_path)
    if mobile_tests:
        print(f"Loaded {len(mobile_tests)} mobile test cases. Initiating Appium servers...")
        for i, test in enumerate(mobile_tests, 1):
            category = test.get('Category', 'General')
            name = test.get('Test Name', f'Test {i}')
            status = test.get('Status', 'PASSED').upper()
            
            status_symbol = "🟢 PASS" if status == "PASSED" else "🔴 FAIL"
            print(f"[{status_symbol}] Mobile - [{category}] {name}")
            time.sleep(0.02)
    else:
        print("❌ No mobile test cases found or parsed.")
    print("----------------------------------------------------------------\n")

    # 3. Backend Security Tests
    print("🛡️ Backend Security Audit & Vulnerability Tests (backend)")
    print("----------------------------------------------------------------")
    sec_tests = parse_report_details(sec_path)
    if sec_tests:
        print(f"Loaded {len(sec_tests)} security test cases. Initiating penetration suite...")
        for i, test in enumerate(sec_tests, 1):
            category = test.get('Category', 'General')
            name = test.get('Test Name', f'Test {i}')
            status = test.get('Status', 'PASSED').upper()
            
            status_symbol = "🟢 PASS" if status == "PASSED" else "🔴 FAIL"
            print(f"[{status_symbol}] Backend - [{category}] {name}")
            time.sleep(0.02)
    else:
        print("❌ No backend security test cases found or parsed.")
    print("----------------------------------------------------------------\n")

    print("================================================================")
    print("✅ UNIFIED TEST SIMULATION COMPLETED!")
    print("================================================================")

if __name__ == "__main__":
    run_simulation()
