#!/usr/bin/env python3
import os
import sys

# Ensure current directory is in python path
current_dir = os.path.dirname(os.path.abspath(__file__))
if current_dir not in sys.path:
    sys.path.insert(0, current_dir)

from app import app

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5002))
    print("\n" + "="*60)
    print(f"🍎 Expenz V2 - Apple Design & Fluid Motion Edition")
    print(f"🔗 Local URL: http://127.0.0.1:{port}")
    print(f"✨ Features: Apple Wallet Card Stack, Liquid Gauges,")
    print(f"   Sonner Toast Stack, Dynamic Island HUD, ⌘K Command Palette,")
    print(f"   AI Statement Dropzone, Apple Intelligence Copilot")
    print("="*60 + "\n")
    app.run(host='0.0.0.0', port=port, debug=True)
