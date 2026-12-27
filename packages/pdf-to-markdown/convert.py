"""Converts a PDF to <output_dir>/<name>/<name>.md with Marker, marking where each page starts.

Page markers look like <!-- page 97 --> and use the page number printed in the book when the PDF has page labels,
or the position in the PDF when it doesn't.
"""

import re
import sys
from pathlib import Path

import pypdfium2
from marker.schema.groups.page import PageGroup

# Marker 2.2.1 leaves the children of a page with no detected blocks as None, then crashes iterating over them.
# Remove these two lines once https://github.com/datalab-to/marker/issues/1150 is fixed.
PageGroup.model_fields["children"].default_factory = list
PageGroup.model_rebuild(force=True)


def label_pages(markdown: str, pdf: pypdfium2.PdfDocument) -> str:
    def marker(match: re.Match[str]) -> str:
        index = int(match[1])
        return f"<!-- page {pdf.get_page_label(index) or index + 1} -->"

    return re.sub(r"^\{(\d+)\}-{48}$", marker, markdown, flags=re.MULTILINE)


def main() -> None:
    if len(sys.argv) < 3:
        sys.exit("Usage: convert.py <output_dir> <pdf> [marker options]")
    output_dir, pdf, *options = sys.argv[1:]

    from marker.scripts.convert_single import convert_single_cli

    convert_single_cli(
        [pdf, *options, "--disable_image_extraction", "--paginate_output", "--output_dir", output_dir],
        standalone_mode=False,
    )

    name = Path(pdf).stem
    output = Path(output_dir, name, f"{name}.md")
    output.write_text(label_pages(output.read_text("utf-8"), pypdfium2.PdfDocument(pdf)), "utf-8")


if __name__ == "__main__":
    main()
