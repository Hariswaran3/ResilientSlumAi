"""
app.py - Entry point for the Voice-to-Text application.
"""

from gui import App


def main() -> None:
    app = App()
    app.mainloop()


if __name__ == "__main__":
    main()
