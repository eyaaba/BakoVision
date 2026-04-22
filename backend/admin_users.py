from supabase import create_client, Client
from typing import Dict, Any
import os


SUPABASE_KEY = os.getenv("SUPABASE_KEY")
SUPABASE_URL = os.getenv("SUPABASE_URL") 



# Create Supabase client
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

def add_user(email: str, password: str, full_name: str, role: str = "staff") -> Dict[str, Any]:
    """
    Create a new user with auth and profile
    """
    try:
        # Create auth user
        response = supabase.auth.admin.create_user({
            "email": email,
            "password": password,
            "email_confirm": True,  # Auto-confirm email
            "user_metadata": {
                "full_name": full_name,
                "role": role
            }
        })
        
        # The trigger will auto-create user_profiles record
        # But we can verify it was created
        if response.user:
            # Optional: Verify profile was created
            profile = supabase.table("user_profiles").select("*").eq("id", response.user.id).execute()
            
            return {
                "success": True,
                "user": response.user,
                "profile_created": len(profile.data) > 0
            }
        else:
            raise Exception("User creation failed")
            
    except Exception as e:
        raise Exception(f"Failed to create user: {str(e)}")


def deactivate_user(user_id: str) -> Dict[str, Any]:
    """
    Deactivate a user (better approach than banning)
    """
    try:
        # Update user_profiles to deactivate
        result = supabase.table("user_profiles").update({
            "is_active": False,
            "updated_at": "now()"
        }).eq("id", user_id).execute()
        
        if not result.data:
            raise Exception("User not found")
        
        # Optional: You can also update auth metadata to track this
        supabase.auth.admin.update_user_by_id(
            user_id,
            {
                "user_metadata": {
                    "is_active": False
                }
            }
        )
        
        return {
            "success": True,
            "message": "User deactivated successfully"
        }
        
    except Exception as e:
        raise Exception(f"Failed to deactivate user: {str(e)}")


def reactivate_user(user_id: str) -> Dict[str, Any]:
    """
    Reactivate a deactivated user
    """
    try:
        # Update user_profiles to activate
        result = supabase.table("user_profiles").update({
            "is_active": True,
            "updated_at": "now()"
        }).eq("id", user_id).execute()
        
        if not result.data:
            raise Exception("User not found")
        
        # Update auth metadata
        supabase.auth.admin.update_user_by_id(
            user_id,
            {
                "user_metadata": {
                    "is_active": True
                }
            }
        )
        
        return {
            "success": True,
            "message": "User reactivated successfully"
        }
        
    except Exception as e:
        raise Exception(f"Failed to reactivate user: {str(e)}")


def delete_user(user_id: str) -> Dict[str, Any]:
    """
    Permanently delete a user
    """
    try:
        # Delete from auth (will cascade to user_profiles due to ON DELETE CASCADE)
        supabase.auth.admin.delete_user(user_id)
        
        return {
            "success": True,
            "message": "User deleted successfully"
        }
        
    except Exception as e:
        raise Exception(f"Failed to delete user: {str(e)}")


def get_all_users() -> Dict[str, Any]:
    """
    Get all users with their profiles
    """
    try:
        # Get all user profiles
        profiles = supabase.table("user_profiles").select("*").order("created_at", desc=True).execute()
        
        return {
            "success": True,
            "users": profiles.data
        }
        
    except Exception as e:
        raise Exception(f"Failed to fetch users: {str(e)}")