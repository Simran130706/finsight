import os, shutil, stat

def remove_readonly(func, path, excinfo):
    try:
        os.chmod(path, stat.S_IWRITE)
        func(path)
    except Exception as e:
        pass

for p in [r'c:\Data_WarehouseProject\finsight\frontend', r'c:\Data_WarehouseProject\finsight\frontend_temp', r'c:\Data_WarehouseProject\frontend']:
    if os.path.exists(p):
        shutil.rmtree(p, onerror=remove_readonly)
