from unittest.mock import patch

import boto3
from moto import mock_aws

from example import cfg, batch, transform


@mock_aws
def demo():
    # Клиент работает с имитацией в памяти. Выход в сеть заблокирован.
    with patch("socket.socket.connect", side_effect=RuntimeError("Offline demo")):
        client = boto3.client("s3", region_name="us-east-1",
                              aws_access_key_id="testing", aws_secret_access_key="testing")
        client.create_bucket(Bucket=cfg["bucket"])
        addr = {"Bucket": cfg["bucket"], "Key": cfg["key"]}
        client.put_object(**addr, Body=batch, ContentType="text/csv")
        body = client.get_object(**addr)["Body"].read()
        assert body == batch and transform(body) == 9360
        print(cfg["key"], len(body), transform(body))


if __name__ == "__main__":
    demo()
