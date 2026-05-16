import argparse
import uvicorn

from core.config import load_config


def parse_args():
    p = argparse.ArgumentParser(description="SENTINEL.VMS")
    p.add_argument("--config", default="config.yaml")
    p.add_argument("--host", default=None)
    p.add_argument("--port", type=int, default=None)
    return p.parse_args()


def main():
    args = parse_args()
    cfg = load_config(args.config)

    host = args.host or cfg.host
    port = args.port or cfg.port

    print(f"SENTINEL.VMS стартует на http://{host}:{port}")
    print(f"  модель:  {cfg.model}")
    print(f"  записи: {cfg.output_dir}")
    print(f"  БД:      {cfg.db_path}")

    uvicorn.run(
        "api.app:app",
        host=host,
        port=port,
        reload=False,
    )


if __name__ == "__main__":
    main()
