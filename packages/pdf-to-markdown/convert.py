"""Runs marker_single with a workaround for a crash on pages that have no detected blocks.

Marker 2.2.1 leaves such a page's children as None, then iterates over them.
Once https://github.com/datalab-to/marker/issues/1150 is fixed, delete this file and call marker_single directly.
"""

from marker.schema.groups.page import PageGroup

PageGroup.model_fields["children"].default_factory = list
PageGroup.model_rebuild(force=True)

if __name__ == "__main__":
    from marker.scripts.convert_single import convert_single_cli

    convert_single_cli()
