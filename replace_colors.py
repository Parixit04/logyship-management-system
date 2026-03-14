import os
import re

directory = 'src'
color_map = {
    r'(text|bg|border|ring)-blue-[456]00([/\d]*)': r'\1-logy-blue\2',
    r'(text|bg|border|ring)-emerald-[456]00([/\d]*)': r'\1-logy-green\2',
    r'(text|bg|border|ring)-green-[456]00([/\d]*)': r'\1-logy-green\2',
    r'(text|bg|border|ring)-red-[456]00([/\d]*)': r'\1-logy-red\2',
    r'(text|bg|border|ring)-rose-[456]00([/\d]*)': r'\1-logy-red\2',
    r'(text|bg|border|ring)-yellow-[456]00([/\d]*)': r'\1-logy-yellow\2',
    r'(text|bg|border|ring)-amber-[456]00([/\d]*)': r'\1-logy-yellow\2',
    r'(text|bg|border|ring)-orange-[456]00([/\d]*)': r'\1-logy-orange\2',
    r'(text|bg|border|ring)-purple-[456]00([/\d]*)': r'\1-logy-purple\2',
    r'(text|bg|border|ring)-gray-[456]00([/\d]*)': r'\1-logy-gray\2',
}

files_changed = 0

for root, dirs, files in os.walk(directory):
    for file in files:
        if file.endswith('.tsx') or file.endswith('.ts'):
            filepath = os.path.join(root, file)
            with open(filepath, 'r', encoding='utf-8') as f:
                content = f.read()
            
            new_content = content
            for pattern, replacement in color_map.items():
                new_content = re.sub(pattern, replacement, new_content)
                
            if new_content != content:
                with open(filepath, 'w', encoding='utf-8') as f:
                    f.write(new_content)
                files_changed += 1

print(f"Replaced colors in {files_changed} files.")
