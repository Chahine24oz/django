from django import template

register = template.Library()


@register.filter
def get_item(dictionary, key):
    """Get item from dictionary by key"""
    if dictionary is None:
        return None
    return dictionary.get(key)


@register.filter
def has_repost(post_id, reposts_data):
    """Check if a post has reposts"""
    if reposts_data is None:
        return False
    return post_id in reposts_data