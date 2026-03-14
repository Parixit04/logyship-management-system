import sys

def log_test():
    with open('testlog.txt', 'a') as f:
        f.write('Testing file write permissions\n')
log_test()
