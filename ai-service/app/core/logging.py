import logging


def get_logger(name: str) -> logging.Logger:
    # Central place to configure structured logging later.
    return logging.getLogger(name)
