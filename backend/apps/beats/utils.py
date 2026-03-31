import boto3
from typing import Optional
from django.conf import settings
from django.core.files.storage import default_storage


def get_signed_media_url(file_name: Optional[str], expires_in: int = 3600):
    if not file_name:
        return None

    bucket = getattr(settings, "AWS_STORAGE_BUCKET_NAME", "")
    if not bucket:
        return default_storage.url(file_name)

    try:
        client = boto3.client(
            "s3",
            region_name=getattr(settings, "AWS_S3_REGION_NAME", None),
            aws_access_key_id=getattr(settings, "AWS_ACCESS_KEY_ID", None),
            aws_secret_access_key=getattr(settings, "AWS_SECRET_ACCESS_KEY", None),
        )
        return client.generate_presigned_url(
            "get_object",
            Params={"Bucket": bucket, "Key": file_name},
            ExpiresIn=expires_in,
        )
    except Exception:
        return None
