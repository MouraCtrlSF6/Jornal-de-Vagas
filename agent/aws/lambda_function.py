"""Inicia o container existente na instância Lightsail por SSH."""

import base64
import ipaddress
import json
import os
import shlex
import tempfile
from pathlib import Path
from urllib.request import urlopen

import boto3
import paramiko
from botocore.config import Config
from cryptography.hazmat.primitives import serialization


lightsail = boto3.client(
    "lightsail",
    config=Config(
        connect_timeout=5,
        read_timeout=10,
        retries={"mode": "standard", "total_max_attempts": 2},
    ),
)


def handler(event, context):
    instance_name = os.environ["LIGHTSAIL_INSTANCE"]
    container_name = os.environ["CONTAINER_NAME"]
    validate_only = event.get("validate_only", False) is True
    access = lightsail.get_instance_access_details(
        instanceName=instance_name, protocol="ssh"
    )["accessDetails"]
    with urlopen("https://checkip.amazonaws.com", timeout=10) as response:
        public_ip = ipaddress.IPv4Address(response.read(64).decode().strip())
    port = {
        "fromPort": 22,
        "toPort": 22,
        "protocol": "tcp",
        "cidrs": [f"{public_ip}/32"],
    }

    try:
        lightsail.open_instance_public_ports(instanceName=instance_name, portInfo=port)
        with tempfile.TemporaryDirectory(prefix="jornal-ssh-") as directory:
            private_key = Path(directory, "key")
            key = serialization.load_pem_private_key(
                access["privateKey"].encode(), password=None
            )
            private_key.write_bytes(
                key.private_bytes(
                    serialization.Encoding.PEM,
                    serialization.PrivateFormat.OpenSSH,
                    serialization.NoEncryption(),
                )
            )
            private_key.chmod(0o600)
            Path(directory, "key-cert.pub").write_text(
                access["certKey"], encoding="utf-8"
            )
            with paramiko.SSHClient() as ssh:
                for host_key in access["hostKeys"]:
                    key = paramiko.PKey.from_type_string(
                        host_key["algorithm"], base64.b64decode(host_key["publicKey"])
                    )
                    ssh.get_host_keys().add(
                        access["ipAddress"], host_key["algorithm"], key
                    )
                ssh.connect(
                    access["ipAddress"],
                    username=access["username"],
                    key_filename=str(private_key),
                    allow_agent=False,
                    look_for_keys=False,
                    timeout=15,
                    banner_timeout=15,
                    auth_timeout=15,
                )
                target = shlex.quote(container_name)
                command = (
                    "sudo -n docker inspect --format "
                    "'{{.Id}} {{.State.Status}}' " + target
                    if validate_only
                    else "sudo -n docker start " + target
                )
                stdin, stdout, stderr = ssh.exec_command(command, timeout=20)
                stdin.close()
                output = stdout.read().decode().strip()
                error = stderr.read().decode().strip()
                status = stdout.channel.recv_exit_status()
                if status != 0:
                    raise RuntimeError(f"SSH retornou {status}: {error}")
                result = {
                    "instance": instance_name,
                    "container": container_name,
                    "action": "validate" if validate_only else "start",
                    "output": output,
                }
                print(json.dumps(result))
                return result
    finally:
        lightsail.close_instance_public_ports(instanceName=instance_name, portInfo=port)
