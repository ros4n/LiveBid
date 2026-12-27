import re
from urllib.parse import quote


def normalize_database_url(url):
    """
    Make a pasted Postgres URL safe to parse.

    Hosts hand out a URL with a password placeholder, and a password holding
    '@', '/', '#' or similar cuts the URL in the wrong place. The last '@'
    before the host is the real separator, so escape what comes before it.
    Already escaped passwords are left alone.
    """
    if not url:
        return url
    # SQLAlchemy only accepts the postgresql:// spelling; some hosts hand out postgres://
    url = re.sub(r"^postgres://", "postgresql://", url.strip())
    match = re.match(r"^(postgresql://[^:/@]+:)(.*)(@[^@/]+/[^@]*)$", url)
    if not match:
        return url
    head, password, tail = match.groups()
    return head + quote(password, safe="%") + tail
